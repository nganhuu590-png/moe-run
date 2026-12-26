# Yêu cầu Moe Run `v24` — Tích Hợp Ảnh Người Thật Từ GitHub (`yuhonas/free-exercise-db`, Unlicense) Cho Toàn Bộ 17 Bài Gym

## Mục tiêu
1. **Thay chế độ mặc định sân khấu Gym sang ảnh người thật** lấy trực tiếp từ **`yuhonas/free-exercise-db`** (2.302★, Unlicense / Public Domain) — tải cục bộ 30 file `.jpg` (2 pha `Bắt đầu` ↔ `Đỉnh động tác` cho 15 động tác / 17 bài tập) vào `app/assets/gym/`, **100% offline**.
2. **Trải nghiệm y như Hevy / Strong / JEFIT:**
   - Trình chiếu mượt 2 khung ảnh người thật (`Tư thế 1/2 · Bắt đầu` ↔ `Tư thế 2/2 · Đỉnh động tác`), nút chọn nhanh khung `1` / `2`, `Tạm dừng/Phát`, đổi tốc độ (`0.75x / 1x / 1.25x`).
   - Giữ nút chuyển sang chế độ **`3D xoay`** (xoay 360°) nếu người dùng muốn xem mô hình 3D.
   - Hiện ảnh thu nhỏ (**thumbnail 48×48**) người thật ngay trên từng dòng bài tập.
3. **100% offline & đóng gói đầy đủ:** precache toàn bộ 30 ảnh trong `sw.js` (`moe-run-offline-v24`), thêm `max-age=86400` cho `/assets/gym/*.jpg` trong `firebase.json`, đăng thẳng lên **`https://nganmoerun.web.app`**.
