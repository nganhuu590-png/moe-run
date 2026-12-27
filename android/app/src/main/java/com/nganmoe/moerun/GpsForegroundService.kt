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
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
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
        private const val MAX_BUFFERED_FIXES = 3600

        private val fixBuffer = ConcurrentLinkedQueue<String>()

        @Volatile
        var onFix: ((String) -> Unit)? = null

        @Volatile
        var isTracking: Boolean = false
            private set

        fun drainBufferJson(): String {
            val sb = StringBuilder("[")
            var first = true
            while (true) {
                val item = fixBuffer.poll() ?: break
                if (!first) sb.append(',')
                sb.append(item)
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
                "{\"lat\":%.6f,\"lng\":%.6f,\"acc\":%.1f,\"spd\":%s,\"ele\":%s,\"ts\":%d}",
                loc.latitude,
                loc.longitude,
                acc,
                spdPart,
                elePart,
                loc.time
            )
        }
    }

    private var locationManager: LocationManager? = null
    private var wakeLock: PowerManager.WakeLock? = null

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
                startInForeground()
                startSatelliteTracking()
                return START_STICKY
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
                    1.5f,
                    this,
                    Looper.getMainLooper()
                )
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
        val json = formatFixJson(location)
        fixBuffer.offer(json)
        while (fixBuffer.size > MAX_BUFFERED_FIXES) {
            fixBuffer.poll()
        }
        onFix?.invoke(json)
    }

    override fun onProviderEnabled(provider: String) {}
    override fun onProviderDisabled(provider: String) {}

    override fun onDestroy() {
        stopSatelliteTracking()
        super.onDestroy()
    }
}
