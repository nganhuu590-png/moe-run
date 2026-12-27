# BÁO CÁO — Moe Run `v32` (Nút Bật Định Vị GPS Trực Tiếp & Hướng Dẫn Tiếng Việt)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v32`, cache `moe-run-offline-v32`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk`:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Thay đổi chính
- Thêm nút **`📍 Bật GPS`** (`#btn-enable-gps`) nổi bật ngay trên `#run-tools-bar` màn hình `Chạy`, tự đổi xanh **`📍 GPS ✓`** khi bắt được vệ tinh (`≤50m`).
- Cho phép bấm trực tiếp vào nhãn **`#gps-badge`** ở góc trên để xin quyền GPS.
- Thêm hộp **`#dlg-gps-help`** hướng dẫn tiếng Việt chi tiết cho iPhone (Safari) & Android, kèm nút **`📍 Bật & Xin quyền GPS ngay`** gọi `navigator.geolocation.getCurrentPosition()` trực tiếp trong cử chỉ chạm (hoặc `MoeNativeGps.requestPermissions()` trên APK).

## 3. Kiểm chứng
- `node --check` sạch 100% · `node --test`: **`36/36 pass`** · **`0 node_modules`**.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (72 file, chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
