# BÁO CÁO — Moe Run `v33` (Tối Ưu Bắt GPS Trên iPhone Safari)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v33`, cache `moe-run-offline-v33`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk`:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Thay đổi chính
- **Bắt GPS 2 bước:** `enableHighAccuracy: true` (10s) → tự chuyển `enableHighAccuracy: false` (`maximumAge: 60000`, `timeout: 10000`) khi timeout trong nhà.
- **Tăng timeout `watchPosition`:** `maximumAge: 3000, timeout: 20000`.
- **Hiển thị trực quan GPS trong nhà (`.gps-warm`):** nút đổi sang xanh dương `📍 GPS ±...m` và hiện dòng `#gps-debug-coords` (tọa độ thật + sai số).
- **Hướng dẫn quyền riêng cho Safari iPhone:** bổ sung bước `aA → Cài đặt trang web → Vị trí → Cho phép` trong `#dlg-gps-help`.
- **Ngoài vùng bản đồ NT/BMT:** vẫn xác nhận tọa độ & đo km/thời gian bình thường.

## 3. Kiểm chứng
- `node --check` sạch 100% · `node --test`: **`37/37 pass`** · **`0 node_modules`**.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (72 file, chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
