# Moe Run v32 — Nút Bật Định Vị GPS Trực Tiếp & Hộp Hướng Dẫn iPhone/Android

## Yêu cầu người dùng
- Người dùng không tìm thấy chỗ bật GPS trên iPhone → thêm **nút bật định vị GPS ngay trên màn hình chạy** + hộp hướng dẫn tiếng Việt từng bước cho iPhone & Android.

## Thay đổi chính (`v32` / `moe-run-offline-v32`)
- **`#btn-enable-gps` (`📍 Bật GPS`):** Nằm ngay trên `#run-tools-bar` màn hình `Chạy`, đổi xanh **`📍 GPS ✓`** khi đã bắt được vệ tinh (`≤50m`).
- **`#gps-badge`:** Có thể bấm trực tiếp trên thanh trên cùng để kích hoạt/xin quyền GPS.
- **`#dlg-gps-help`:** Hộp hướng dẫn tiếng Việt khi chưa cấp quyền hoặc GPS yếu, kèm nút **`📍 Bật & Xin quyền GPS ngay`** gọi thẳng `navigator.geolocation.getCurrentPosition()` trong cử chỉ chạm (kích hoạt popup xin quyền iOS/Android) hoặc `window.MoeNativeGps.requestPermissions()` trên APK.
- Bump `v32` trên Web, SW, Admin, Android APK (`versionCode = 32`) và GitHub Actions (`36` tests).
