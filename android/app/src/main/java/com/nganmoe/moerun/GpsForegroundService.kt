package com.nganmoe.moerun

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.GnssStatus
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import java.io.File
import java.util.Locale
import java.util.concurrent.ConcurrentLinkedQueue

class GpsForegroundService : Service(), LocationListener {

    companion object {
        const val CHANNEL_ID = "moe_run_gps_channel"
        const val NOTIFICATION_ID = 2701
        const val ACTION_START = "com.nganmoe.moerun.action.START_GPS"
        const val ACTION_STOP = "com.nganmoe.moerun.action.STOP_GPS"
        const val ACTION_UPDATE_STATS = "com.nganmoe.moerun.action.UPDATE_STATS"
        const val EXTRA_DIST = "dist_km"
        const val EXTRA_DURATION = "duration"
        const val EXTRA_PACE = "pace"
        private const val MAX_BUFFERED_FIXES = 14400
        private const val DISK_BUFFER_FILE = "gps_fix_buffer.jsonl"

        private val fixBuffer = ConcurrentLinkedQueue<String>()
        private val diskLock = Any()

        @Volatile
        var onFix: ((String) -> Unit)? = null

        @Volatile
        var isTracking: Boolean = false
            private set

        @Volatile
        var nativeDistanceM: Double = 0.0
            private set

        @Volatile
        var usedSatellites: Int = 0
            private set

        @Volatile
        private var startWallMs: Long = 0L

        private var lastValidLoc: Location? = null

        private fun appendFixToDisk(context: Context, json: String) {
            synchronized(diskLock) {
                try {
                    val file = File(context.filesDir, DISK_BUFFER_FILE)
                    file.appendText(json + "\n", Charsets.UTF_8)
                    if (file.length() > 2_000_000L) {
                        val lines = file.readLines(Charsets.UTF_8)
                        val keep = if (lines.size > MAX_BUFFERED_FIXES) lines.takeLast(MAX_BUFFERED_FIXES) else lines
                        file.writeText(keep.joinToString("\n") + "\n", Charsets.UTF_8)
                    }
                } catch (_: Throwable) {}
            }
        }

        private fun clearDiskBuffer(context: Context) {
            synchronized(diskLock) {
                try {
                    val file = File(context.filesDir, DISK_BUFFER_FILE)
                    if (file.exists()) file.delete()
                } catch (_: Throwable) {}
            }
        }

        fun drainBufferJson(context: Context? = null): String {
            val merged = LinkedHashMap<String, String>()
            var anonIdx = 0
            val tsRegex = Regex("\"ts\":(\\d+)")
            val addLine = { raw: String ->
                val line = raw.trim()
                if (line.startsWith("{") && line.endsWith("}")) {
                    val key = tsRegex.find(line)?.groupValues?.get(1) ?: "a_${anonIdx++}"
                    merged[key] = line
                }
            }
            if (context != null) {
                synchronized(diskLock) {
                    try {
                        val file = File(context.filesDir, DISK_BUFFER_FILE)
                        if (file.exists()) {
                            file.forEachLine(Charsets.UTF_8) { addLine(it) }
                            file.delete()
                        }
                    } catch (_: Throwable) {}
                }
            }
            while (true) {
                val item = fixBuffer.poll() ?: break
                addLine(item)
            }
            val sb = StringBuilder("[")
            var first = true
            for (v in merged.values) {
                if (!first) sb.append(',')
                sb.append(v)
                first = false
            }
            sb.append(']')
            return sb.toString()
        }

        private fun formatFixJson(loc: Location): String {
            val acc = if (loc.hasAccuracy()) loc.accuracy.toDouble() else 0.0
            val spd = if (loc.hasSpeed()) loc.speed.toDouble() else -1.0
            val ele = if (loc.hasAltitude()) loc.altitude else Double.NaN
            val elePart = if (ele.isNaN() || ele.isInfinite()) "null" else String.format(Locale.US, "%.1f", ele)
            val spdPart = if (spd < 0.0 || spd.isNaN() || spd.isInfinite()) "null" else String.format(Locale.US, "%.2f", spd)
            return String.format(
                Locale.US,
                "{\"lat\":%.6f,\"lng\":%.6f,\"acc\":%.1f,\"spd\":%s,\"ele\":%s,\"sat\":%d,\"ts\":%d}",
                loc.latitude,
                loc.longitude,
                acc,
                spdPart,
                elePart,
                usedSatellites,
                loc.time
            )
        }
    }

    private var locationManager: LocationManager? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private val gnssCallback: GnssStatus.Callback = object : GnssStatus.Callback() {
        override fun onSatelliteStatusChanged(status: GnssStatus) {
            var used = 0
            for (i in 0 until status.satelliteCount) {
                if (status.usedInFix(i)) used++
            }
            usedSatellites = used
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        locationManager = getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopSatelliteTracking()
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_UPDATE_STATS -> {
                val dist = intent.getStringExtra(EXTRA_DIST) ?: "0.00"
                val dur = intent.getStringExtra(EXTRA_DURATION) ?: "00:00:00"
                val pace = intent.getStringExtra(EXTRA_PACE) ?: "--:--"
                updateNotificationStats(dist, dur, pace)
                return START_STICKY
            }
            else -> {
                if (!isTracking) {
                    nativeDistanceM = 0.0
                    lastValidLoc = null
                    startWallMs = System.currentTimeMillis()
                    fixBuffer.clear()
                    clearDiskBuffer(applicationContext)
                }
                startInForeground()
                startSatelliteTracking()
                return START_REDELIVER_INTENT
            }
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            val ch = NotificationChannel(
                CHANNEL_ID,
                "Moe Run GPS Offline",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Ghi nhận GPS vệ tinh liên tục kể cả khi tắt màn hình hoặc mất mạng"
                setShowBadge(false)
            }
            mgr?.createNotificationChannel(ch)
        }
    }

    private fun buildNotification(title: String = "Moe Run · GPS vệ tinh đang chạy", content: String = "Đo quãng đường 100% offline — chạm để mở lại app"): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val piFlags = PendingIntent.FLAG_UPDATE_CURRENT or
            (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
        val pendingOpen = PendingIntent.getActivity(this, 0, openIntent, piFlags)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle(title)
            .setContentText(content)
            .setOngoing(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pendingOpen)
            .build()
    }

    private fun updateNotificationStats(distKm: String, duration: String, pace: String) {
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
        val notif = buildNotification(
            "Moe Run · $distKm km ($duration)",
            "Tốc độ $pace /km · GPS vệ tinh offline"
        )
        mgr.notify(NOTIFICATION_ID, notif)
    }

    private fun startInForeground() {
        val notif = buildNotification()
        val fgsType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notif, fgsType)
    }

    @SuppressLint("MissingPermission")
    private fun startSatelliteTracking() {
        if (isTracking) return
        val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
        if (wakeLock == null) {
            wakeLock = pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MoeRun::GpsWakeLock")
        }
        try {
            if (wakeLock?.isHeld == false) {
                wakeLock?.acquire(6 * 60 * 60 * 1000L)
            }
        } catch (_: Throwable) {}

        val lm = locationManager ?: return
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(
                    LocationManager.GPS_PROVIDER,
                    1000L,
                    0f,
                    this,
                    Looper.getMainLooper()
                )
                try {
                    lm.registerGnssStatusCallback(gnssCallback, Handler(Looper.getMainLooper()))
                } catch (_: Throwable) {}
                isTracking = true
            }
        } catch (_: SecurityException) {
            isTracking = false
        } catch (_: Throwable) {
            isTracking = false
        }
    }

    private fun stopSatelliteTracking() {
        isTracking = false
        usedSatellites = 0
        lastValidLoc = null
        startWallMs = 0L
        try {
            locationManager?.unregisterGnssStatusCallback(gnssCallback)
        } catch (_: Throwable) {}
        try {
            locationManager?.removeUpdates(this)
        } catch (_: Throwable) {}
        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
        } catch (_: Throwable) {}
    }

    override fun onLocationChanged(location: Location) {
        // Reject stale cached fixes older than 5 seconds (true 1Hz GNSS only)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN_MR1) {
            val ageNs = SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos
            if (ageNs > 5_000_000_000L) return
        }
        val acc = if (location.hasAccuracy()) location.accuracy.toDouble() else 999.0
        val prev = lastValidLoc
        val gapSec = if (prev != null) ((location.time - prev.time) / 1000.0).coerceAtLeast(0.4) else 0.0
        val maxAccAllowed = if (gapSec >= 15.0) 60.0 else 45.0
        // Reject coarse cell-tower / multipath glitches BEFORE buffering or pushing to WebView
        if (acc > maxAccAllowed) return
        if (prev != null) {
            val distCheckM = prev.distanceTo(location).toDouble()
            if (distCheckM / gapSec > 11.0 && distCheckM > 35.0) return
            val repSpd = if (location.hasSpeed()) location.speed.toDouble() else (distCheckM / gapSec)
            if (distCheckM >= 2.0 && (repSpd >= 0.5 || distCheckM >= 4.0)) {
                nativeDistanceM += distCheckM
                lastValidLoc = location
            }
        } else {
            lastValidLoc = location
        }
        val elapsedSec = if (startWallMs > 0L) ((System.currentTimeMillis() - startWallMs) / 1000L).coerceAtLeast(0L) else 0L
        val h = elapsedSec / 3600L
        val m = (elapsedSec % 3600L) / 60L
        val s = elapsedSec % 60L
        val durStr = String.format(Locale.US, "%02d:%02d:%02d", h, m, s)
        val distKm = String.format(Locale.US, "%.2f", nativeDistanceM / 1000.0)
        val paceStr = if (nativeDistanceM >= 20.0 && elapsedSec > 0L) {
            val pSec = (elapsedSec / (nativeDistanceM / 1000.0)).toLong()
            String.format(Locale.US, "%d:%02d", pSec / 60L, pSec % 60L)
        } else {
            "--:--"
        }
        updateNotificationStats(distKm, durStr, paceStr)
        val json = formatFixJson(location)
        fixBuffer.offer(json)
        while (fixBuffer.size > MAX_BUFFERED_FIXES) {
            fixBuffer.poll()
        }
        appendFixToDisk(applicationContext, json)
        onFix?.invoke(json)
    }

    override fun onProviderEnabled(provider: String) {}
    override fun onProviderDisabled(provider: String) {}

    override fun onDestroy() {
        stopSatelliteTracking()
        super.onDestroy()
    }
}
