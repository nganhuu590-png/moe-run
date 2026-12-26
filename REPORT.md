# BÁO CÁO — Moe Run `v27` (Dự Án App Android `.apk` Offline 100% · GPS Vệ Tinh Nền · GitHub Actions Cloud Build)

## 1. Nâng cấp cốt lõi đã hoàn thiện
- **Dự án Native Android Kotlin (`D:\appchaybo\duanaaa\android\`, `0 node_modules` trên ổ `D:`):**
  - Gradle 8.7 / AGP 8.5.2 / Kotlin 1.9.24 (`minSdk 26`, `compileSdk 34`, `targetSdk 34`, `versionCode = 27`, `versionName = "27.0"`).
  - Task `syncWebAssets` tự chép chung mã nguồn `app/` vào `assets/www/` khi build; `WebViewAssetLoader` nạp `https://appassets.androidplatform.net/assets/www/index.html` hoàn toàn offline — **không bao giờ lo web mất mạng hay bị xóa cache**.
  - **`GpsForegroundService.kt`**: Foreground Service `location` + `PARTIAL_WAKE_LOCK` + thông báo im lặng + đọc trực tiếp **`LocationManager.GPS_PROVIDER`** (vệ tinh phần cứng hoạt động ngay cả khi bật chế độ máy bay), JSON chuẩn `Locale.US`, đệm `ConcurrentLinkedQueue` (3600 điểm) không rớt dữ liệu khi khóa màn hình.
  - **`MainActivity.kt`**: cầu `@JavascriptInterface` `MoeNativeGps` (`isAvailable`, `startTracking`, `stopTracking`, `drainBuffer`, `requestPermissions`, `getAppVersion`), xin quyền runtime Android 8–14.
- **Tự động build APK trên Cloud (`.github/workflows/build-android-apk.yml`):**
  - Tự chạy `node --test`, build `:app:assembleRelease` bằng JDK 17 + Android SDK + Gradle 8.7, dùng keystore cố định (cache/secret để cài đè bản mới giữ nguyên dữ liệu), xuất artifact & phát hành **`MoeRun-v27-android.apk`** tại tag `android-latest`.
- **Tích hợp cầu `MoeNativeGps` trong `app/`:**
  - `app/tracker.js`: thêm `hasNativeAndroidGps()`, `ingestNativeFixJson()`, `drainNativeGpsBuffer()`, ưu tiên GPS vệ tinh Android native (fallback `navigator.geolocation` trên web).
  - `app/app.js`: gọi `navigator.storage?.persist?.()`, hiển thị **`App Offline ✓`** khi chạy trong APK.
  - `app/science.js`: thêm **#28 Paziewski et al. (2019), *GPS Solutions* 23:98 (`DOI: 10.1007/s10291-019-0892-5`)** và 2 repo Android offline (`jannis3005/FitoTrack`, `capacitor-community/background-geolocation` — tổng **20 repo GitHub**).
  - `app/index.html`: cập nhật `#dlg-install` rõ 2 cách cài offline (App Android `.apk` + Home Screen), nâng `v27` & `sw.js` (`moe-run-offline-v27`).

## 2. Kiểm chứng thực tế trên ổ `D:` & Google Hosting
- `node --check`: sạch 100% · `node --test`: **`31/31 pass`** · **`NODE_MODULES_COUNT=0`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):** đã deploy `v27` (69 files).
- Gói nén: `D:\appchaybo\moe-run-app.zip` (**`3.54 MB`**, `69` entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
