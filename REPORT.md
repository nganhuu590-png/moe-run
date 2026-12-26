# BÁO CÁO — Moe Run `v24` (Tích Hợp 30 Ảnh Người Thật Tập Gym Từ GitHub `yuhonas/free-exercise-db` · 100% Offline)

## 1. Nâng cấp cốt lõi đã hoàn thiện
- **Tích hợp 30 ảnh người thật (15 động tác × 2 pha chuẩn, phủ đủ 17/17 bài tập) từ `yuhonas/free-exercise-db` (Unlicense / Public Domain):**
  - Tải cục bộ vào `D:\appchaybo\duanaaa\app\assets\gym\` (chỉ **1.8 MB** tổng, xác minh đủ `30/30` file JPEG hợp lệ), precache toàn bộ trong `app/sw.js` (`moe-run-offline-v24`), thêm `max-age=86400` cho `/assets/gym/*.jpg` trong `firebase.json` (giữ `no-cache` cho `/`, `/index.html`, `*.js`, `*.css`, `/sw.js`).
  - **Sân khấu Gym mặc định (`📸 Ảnh thật`):** chuyển mượt 2 tư thế người thật (`TƯ THẾ 1/2 · BẮT ĐẦU` ↔ `TƯ THẾ 2/2 · ĐỈNH ĐỘNG TÁC`), nút chọn tay khung **`1` / `2`**, `Tạm dừng/Phát`, đổi tốc độ (`0.75x / 1x / 1.25x`), hiển thị cạnh **Bản đồ cơ giải phẫu `TRƯỚC / SAU`**.
  - **Giữ tùy chọn `🧊 3D xoay`:** chuyển đổi mượt sang mô hình 3D studio xoay 360° khi cần xem góc tự do.
  - **Ảnh thu nhỏ (`48×48` thumbnail)** người thật ngay trên từng dòng bài tập (chuẩn Hevy / Strong / JEFIT).
  - Tinh chỉnh mobile `<520px`: ẩn nhãn nguồn nhỏ góc dưới trái để không chạm nút `1`, đổi gợi ý thành `"chạm để xem ảnh & ghi hiệp"`.

## 2. Kiểm chứng thực tế trên ổ `D:` & Google Hosting
- `node --check`: sạch 100% · `node --test`: **28/28 pass** · **`0 node_modules`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):**
  - Trình duyệt **`1280×800` & `390×844`**: kiểm chứng `v24`, Tab `🏋️ Gym` hiện ảnh thật sắc nét (`Goblet Squat`, `Glute Bridge` khung `1` & `2`, `Barbell Back Squat`), toàn bộ `<img>` có `naturalWidth > 0`, đủ thumbnail `48×48`, không tràn ngang — **`50/50` HTTP `200 OK`, `0` lỗi console / `0` uncaught / `0` lỗi network**.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (**`2.4 MB`**, 48 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
