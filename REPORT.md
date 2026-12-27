# BÁO CÁO — Moe Run `v35` (Khớp Đường Thực A* 100% Offline & Chống Mất Điểm Cua Android)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v35`, cache `moe-run-offline-v35`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk` (`v35`):** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v35-android.apk`**
- **Trang Releases mới nhất:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Nguyên nhân & Giải pháp `v35`
- **Nguyên nhân thực tế:** Khi tắt màn hình bằng nút nguồn trên iPhone/Android Chrome, hệ điều hành dừng tạm thời `watchPosition()`. Khi mở máy lại, 2 điểm GPS cách nhau xa nên trước đây nối thẳng cắt qua nhà & hụt km.
- **Lớp 1 — Offline A* Road-Graph Matcher (`app/router.js`):** Xây đồ thị đường phố vô hướng trực tiếp từ bản đồ OSM offline có sẵn (`nhatrang-map.json.gz` & `bmt-map.json.gz`), 0 thư viện ngoài, 0 URL mạng. Khi gap `>= 8s` hoặc khoảng nhảy `>= 35m`, A* tự dò đường phố thực nối giữa 2 điểm (NT ~`1.4 ms`, BMT ~`0.4 ms`), chèn đỉnh khúc cua `snapped: true` và cộng **đúng quãng đường thực (km)**.
- **Lớp 2 — Sửa buổi chạy cũ trong Lịch sử:** Thêm `updateRun()` (`storage.js`) và nút **`Khớp đường`** trên từng buổi chạy GPS để tái tạo đường cong & cập nhật lại km/pace/tốc độ TB/kcal/rTSS.
- **Lớp 3 — Phòng ngừa từ gốc (iPhone OLED & Android APK `v35`):**
  - Đổi nút `#btn-lock` sang **`🔒 Bỏ túi`** rõ ràng (giữ `WakeLock` + nền đen tuyền OLED) và nhắc ngay khi bấm `BẮT ĐẦU` trên Web.
  - Android `GpsForegroundService.kt` lưu bền `gps_fix_buffer.jsonl` (tối đa `14.400` điểm ~4 giờ) xuống đĩa chống mất khúc cua nếu WebView bị hệ điều hành thu hồi.
  - Thêm quyền `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, bridge `requestBatteryUnrestricted()` và nút **`🔋 Tắt tối ưu pin Android`** trong `#dlg-gps-help`.
- **Service Worker:** Precache `./router.js`, nâng `CACHE_NAME` lên `moe-run-offline-v35`.

## 3. Kiểm chứng
- `node --check` sạch 100% toàn bộ `app/*.js`.
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`39/39 pass`** (bao gồm test thật trên cả `nhatrang-map.json.gz` & `bmt-map.json.gz`).
- **`0 node_modules`**, 100% ổ `D:`.
