# Moe Run v33 — Tối Ưu Bắt GPS Trên iPhone (2-Stage Fallback + Phản Hồi Trong Nhà)

## Yêu cầu người dùng
- Đã bật định vị trên iPhone nhưng ứng dụng chưa hiện GPS.

## Nguyên nhân & bản sửa (`v33` / `moe-run-offline-v33`)
1. **iPhone trong nhà chậm khóa vệ tinh (`enableHighAccuracy: true` timeout):**
   - `tracker.js` nâng `watchPosition` lên `{ enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }`.
   - `requestGpsPermissionAndLock()` dùng cơ chế **2 bước**: thử GPS chính xác cao (10s) → nếu timeout/yếu tự thử lại chế độ nhanh (`enableHighAccuracy: false`, `maximumAge: 60000`, `timeout: 10000`) để khóa GPS ngay trong nhà.
2. **Hiển thị rõ khi GPS >50m (trong nhà):** thêm class `.chip-btn.gps-warm` (xanh dương) hiện **`📍 GPS ±...m`** thay vì nút đỏ `📍 Bật GPS`, cộng dòng **`#gps-debug-coords`** hiện tọa độ thật & sai số.
3. **Ngoài vùng bản đồ NT/BMT vẫn báo rõ tọa độ:** cả `onGpsGotPosition` lẫn `#btn-gps-center` hiển thị rõ tọa độ thực nếu đang ở ngoài NT/BMT.
4. **Hướng dẫn quyền riêng từng trang trên Safari iPhone:** bổ sung bước 4 (`aA` hoặc biểu tượng bên trái link → **Cài đặt trang web → Vị trí → Cho phép**) + nhắc mở bằng Safari nếu đang ở trong Zalo.
- Bump `v33` trên Web, SW, Admin, Android APK (`versionCode = 33`) và GitHub Actions (`37` tests).
