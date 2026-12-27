package com.nganmoe.moerun

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader

    private val permLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        val fineGranted = results[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            hasPermission(Manifest.permission.ACCESS_FINE_LOCATION)
        if (fineGranted && pendingStartAfterPermission) {
            pendingStartAfterPermission = false
            startGpsService()
        }
    }

    private var pendingStartAfterPermission = false

    inner class NativeGpsBridge {
        @JavascriptInterface
        fun isAvailable(): Boolean = true

        @JavascriptInterface
        fun getAppVersion(): String = "37.0"

        @JavascriptInterface
        fun getSatelliteCount(): Int = GpsForegroundService.usedSatellites

        @JavascriptInterface
        fun isBatteryUnrestricted(): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val pm = getSystemService(POWER_SERVICE) as? PowerManager
                pm?.isIgnoringBatteryOptimizations(packageName) == true
            } else {
                true
            }
        }

        @JavascriptInterface
        fun requestBatteryUnrestricted() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    try {
                        val pm = getSystemService(POWER_SERVICE) as? PowerManager
                        if (pm?.isIgnoringBatteryOptimizations(packageName) == true) return@runOnUiThread
                        val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                            data = Uri.parse("package:$packageName")
                        }
                        startActivity(intent)
                    } catch (_: Throwable) {
                        try {
                            startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                        } catch (_: Throwable) {}
                    }
                }
            }
        }

        @JavascriptInterface
        fun updateLiveStats(distKm: String, duration: String, pace: String) {
            if (!GpsForegroundService.isTracking) return
            runOnUiThread {
                try {
                    val intent = Intent(this@MainActivity, GpsForegroundService::class.java).apply {
                        action = GpsForegroundService.ACTION_UPDATE_STATS
                        putExtra(GpsForegroundService.EXTRA_DIST, distKm)
                        putExtra(GpsForegroundService.EXTRA_DURATION, duration)
                        putExtra(GpsForegroundService.EXTRA_PACE, pace)
                    }
                    startService(intent)
                } catch (_: Throwable) {}
            }
        }

        @JavascriptInterface
        fun updateWidget(weeklyKm: String, rankLabel: String, nextGym: String) {
            runOnUiThread {
                try {
                    MoeRunWidgetProvider.updateAllWidgets(this@MainActivity, weeklyKm, rankLabel, nextGym)
                } catch (_: Throwable) {}
            }
        }

        @JavascriptInterface
        fun sendSosSms(phone: String, body: String) {
            runOnUiThread {
                try {
                    val clean = phone.replace(Regex("[^\\d+]"), "")
                    val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$clean")).apply {
                        putExtra("sms_body", body)
                    }
                    startActivity(intent)
                } catch (_: Throwable) {}
            }
        }

        @JavascriptInterface
        fun openApkDownload(url: String) {
            if (!url.startsWith("https://github.com/nganhuu590-png/moe-run/")) return
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: Throwable) {}
            }
        }

        @JavascriptInterface
        fun checkUpdate() {
            Thread {
                var resultJson = "{\"ok\":false,\"error\":\"Không kết nối được GitHub\"}"
                try {
                    val conn = (URL("https://api.github.com/repos/nganhuu590-png/moe-run/releases/tags/android-latest").openConnection() as HttpURLConnection).apply {
                        requestMethod = "GET"
                        connectTimeout = 8000
                        readTimeout = 8000
                        setRequestProperty("Accept", "application/vnd.github+json")
                        setRequestProperty("User-Agent", "MoeRunAndroid/37.0")
                    }
                    if (conn.responseCode == 200) {
                        val text = conn.inputStream.bufferedReader().use { it.readText() }
                        val obj = JSONObject(text)
                        val assets = obj.optJSONArray("assets")
                        var apkName = ""
                        var apkUrl = ""
                        var apkVer = 0
                        if (assets != null) {
                            for (i in 0 until assets.length()) {
                                val a = assets.getJSONObject(i)
                                val nm = a.optString("name")
                                if (nm.endsWith(".apk")) {
                                    apkName = nm
                                    apkUrl = a.optString("browser_download_url")
                                    val m = Regex("v(\\d+)").find(nm)
                                    apkVer = m?.groupValues?.get(1)?.toIntOrNull() ?: 0
                                    break
                                }
                            }
                        }
                        val hasUpdate = apkVer > 37
                        val out = JSONObject()
                            .put("ok", true)
                            .put("currentVersion", 37)
                            .put("latestVersion", apkVer)
                            .put("hasUpdate", hasUpdate)
                            .put("name", apkName)
                            .put("url", apkUrl)
                        resultJson = out.toString()
                    }
                    conn.disconnect()
                } catch (_: Throwable) {}
                runOnUiThread {
                    val escaped = resultJson.replace("\\", "\\\\").replace("'", "\\'")
                    webView.evaluateJavascript("window.__MOE_UPDATE_RESULT && window.__MOE_UPDATE_RESULT('$escaped');", null)
                }
            }.start()
        }

        @JavascriptInterface
        fun requestPermissions() {
            runOnUiThread { requestNeededPermissions(startAfter = false) }
        }

        @JavascriptInterface
        fun startTracking() {
            runOnUiThread {
                if (hasPermission(Manifest.permission.ACCESS_FINE_LOCATION)) {
                    startGpsService()
                } else {
                    requestNeededPermissions(startAfter = true)
                }
            }
        }

        @JavascriptInterface
        fun stopTracking() {
            runOnUiThread { stopGpsService() }
        }

        @JavascriptInterface
        fun drainBuffer(): String = GpsForegroundService.drainBufferJson(this@MainActivity)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            cacheMode = WebSettings.LOAD_DEFAULT
            mediaPlaybackRequiresUserGesture = false
            setGeolocationEnabled(true)
        }

        webView.addJavascriptInterface(NativeGpsBridge(), "MoeNativeGps")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url
                val host = url.host?.lowercase() ?: ""
                if (host == "appassets.androidplatform.net" || host == "nganmoerun.web.app" || host == "nganmoerun.firebaseapp.com" || host == "accounts.google.com") {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url.toString())))
                    true
                } catch (_: Throwable) {
                    false
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                callback?.invoke(origin, hasPermission(Manifest.permission.ACCESS_FINE_LOCATION), false)
            }
        }

        GpsForegroundService.onFix = { json ->
            runOnUiThread {
                val escaped = json.replace("\\", "\\\\").replace("'", "\\'")
                webView.evaluateJavascript("window.__MOE_NATIVE_GPS_PUSH && window.__MOE_NATIVE_GPS_PUSH('$escaped');", null)
            }
        }

        if (savedInstanceState == null) {
            webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
        }
        requestNeededPermissions(startAfter = false)
    }

    private fun hasPermission(perm: String): Boolean {
        return ContextCompat.checkSelfPermission(this, perm) == PackageManager.PERMISSION_GRANTED
    }

    private fun requestNeededPermissions(startAfter: Boolean) {
        val missing = mutableListOf<String>()
        if (!hasPermission(Manifest.permission.ACCESS_FINE_LOCATION)) {
            missing += Manifest.permission.ACCESS_FINE_LOCATION
        }
        if (!hasPermission(Manifest.permission.ACCESS_COARSE_LOCATION)) {
            missing += Manifest.permission.ACCESS_COARSE_LOCATION
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !hasPermission(Manifest.permission.POST_NOTIFICATIONS)
        ) {
            missing += Manifest.permission.POST_NOTIFICATIONS
        }
        if (missing.isNotEmpty()) {
            pendingStartAfterPermission = startAfter
            permLauncher.launch(missing.toTypedArray())
        } else if (startAfter) {
            startGpsService()
        }
    }

    private fun startGpsService() {
        val intent = Intent(this, GpsForegroundService::class.java).apply {
            action = GpsForegroundService.ACTION_START
        }
        ContextCompat.startForegroundService(this, intent)
    }

    private fun stopGpsService() {
        val intent = Intent(this, GpsForegroundService::class.java).apply {
            action = GpsForegroundService.ACTION_STOP
        }
        startService(intent)
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) {
            webView.evaluateJavascript("window.__MOE_NATIVE_GPS_WAKE && window.__MOE_NATIVE_GPS_WAKE();", null)
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        GpsForegroundService.onFix = null
        super.onDestroy()
    }
}
