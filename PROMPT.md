# Yêu cầu Moe Run `v27` — App Android (`.apk`) Cài Thẳng Offline 100% · GPS Vệ Tinh Nền Tắt Màn Hình · Tự Động Build Cloud Trên GitHub Actions

## 1. Mục tiêu
Biến Moe Run thành **ứng dụng Android `.apk` thật** cài thẳng vào máy (đóng gói sẵn toàn bộ bản đồ offline TP. Nha Trang + TP. Buôn Ma Thuột + 50 ảnh Gym — **không bao giờ lo web không mở được khi mất mạng**), dùng **dịch vụ nền GPS vệ tinh phần cứng (`LocationManager.GPS_PROVIDER`)** chạy mượt cả khi bật chế độ máy bay và tắt màn hình, đồng thời nâng cấp tự động qua **GitHub Actions** từ chung 1 mã nguồn `app/`.

## 2. Ràng buộc bất biến
- 100% lưu trên ổ `D:` (`D:\appchaybo\duanaaa\` & `D:\appchaybo\vietprompt\`), **`0 node_modules`**, không cài Java/Android SDK nặng trên Windows.
- Một nguồn sự thật duy nhất (`app/`): Gradle `syncWebAssets` tự chép `app/` vào `android/app/src/main/assets/www/` khi build APK; đồng thời giữ nguyên Web/PWA **`https://nganmoerun.web.app`**.
- Xóa cache cũ, nâng `CACHE_NAME` lên `moe-run-offline-v27`, `versionCode = 27`, `versionName = "27.0"`.
- Mọi viết tắt hiển thị tiếng Việt rõ ràng; chỉ trích nguồn Google Scholar có mã DOI thật & repo GitHub uy tín.

## 3. Ưu tiên tránh xung đột
`(1) Offline 100% trong gói APK + GPS vệ tinh phần cứng không rớt khi tắt màn hình` → `(2) Chung 1 mã nguồn app/ cho cả APK & Web` → `(3) Tự động build & phát hành APK trên GitHub Actions, 0 rác trên máy`.

## 4. Chức năng cốt lõi
- **Dự án Native Android Kotlin (`D:\appchaybo\duanaaa\android\`):**
  - `WebViewAssetLoader` nạp `https://appassets.androidplatform.net/assets/www/index.html` trực tiếp từ bộ nhớ APK (không bao giờ bị xóa cache).
  - `GpsForegroundService.kt`: dịch vụ nền `foregroundServiceType="location"`, `PARTIAL_WAKE_LOCK`, thông báo im lặng, đọc trực tiếp `LocationManager.GPS_PROVIDER` (100% offline), định dạng JSON chuẩn `Locale.US`, hàng đợi đệm `ConcurrentLinkedQueue` (3600 điểm) không mất tọa độ khi khóa màn hình.
  - `MainActivity.kt`: cầu nối `@JavascriptInterface` `MoeNativeGps` (`isAvailable`, `startTracking`, `stopTracking`, `drainBuffer`, `requestPermissions`, `getAppVersion`), xin quyền runtime Android 8–14 (`ACCESS_FINE_LOCATION`, `POST_NOTIFICATIONS`).
- **Tích hợp `app/` (`tracker.js`, `app.js`, `science.js`, `index.html`, `sw.js`):**
  - `RunTracker` tự phát hiện `hasNativeAndroidGps()`, ưu tiên GPS vệ tinh Android native (fallback `navigator.geolocation` trên web), tự xả bộ đệm `drainNativeGpsBuffer()` khi mở lại màn hình.
  - Bổ sung `navigator.storage?.persist?.()` cho bản Web/PWA; nhãn `App Offline ✓` khi chạy trong APK.
  - Bổ sung trích dẫn khoa học #28 (**Paziewski et al., 2019 — *GPS Solutions*, DOI: `10.1007/s10291-019-0892-5`**) và 2 repo mã nguồn mở (`OpenTracksApp/OpenTracks`, `jannis3005/FitoTrack` — tổng **20 repo GitHub**).
  - Cập nhật hộp hướng dẫn cài đặt `#dlg-install` giới thiệu rõ 2 cách cài 100% offline (App Android `.apk` + Cài Home Screen).
- **GitHub Actions (`.github/workflows/build-android-apk.yml`):**
  - Tự chạy `node --test`, cài JDK 17 + Android SDK + Gradle 8.7 trên cloud, build `:app:assembleRelease` với keystore cố định (cache/secret để nâng cấp đè mượt không mất dữ liệu), upload artifact & phát hành **`MoeRun-v27-android.apk`** tại Release `android-latest`.

## 5. Tiêu chí nghiệm thu
- `node --check` sạch 100%, `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` đạt **`31/31 pass`**, `0 node_modules`.
- Kiểm chứng đầy đủ cấu trúc Kotlin/Gradle/Manifest/Workflow & giả lập cầu `MoeNativeGps` trong unit test.
- Đóng gói `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/` (`BACKSLASH_COUNT=0`), deploy `v27` lên `https://nganmoerun.web.app`, kiểm chứng trình duyệt `0` lỗi console/network.
- Cập nhật `HANDOFF.md`, `REPORT.md`, commit git, thử `git push origin main` và bắn tóm tắt về Zalo.
