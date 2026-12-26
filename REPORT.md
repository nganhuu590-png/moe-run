# BÁO CÁO — Moe Run `v25` (Gym PPL + Bụng · 50 Ảnh Thật · 1RM/TDEE/HRmax/Volume · Huy Hiệu SVG Động · 27 DOI)

## 1. Nâng cấp cốt lõi đã hoàn thiện
- **Gym chia lịch chuẩn khoa học Push/Pull/Legs + Bụng (`GYM_PPL_SPLITS`):**
  - 4 buổi chuyên biệt (**22 bài**, **50 ảnh người thật** `yuhonas/free-exercise-db` 2.96 MB offline, precache đủ trong `app/sw.js` `moe-run-offline-v25b`): `Ngực·Tay sau·Bụng`, `Lưng·Tay trước·Bụng`, `Chân·Mông`, `Bổ trợ chạy`.
  - Hộp giải thích khoa học `#gym-split-science` (Schoenfeld 2016/2017, ACSM 2009), bộ lọc 6 nhóm cơ, mục **Khởi động động 5p & Thả lỏng 5p** (`Behm et al. 2016`).
  - **Ước tính `1RM` trực tiếp (`Brzycki 1993` / Epley fallback)** ngay cạnh `Tổng tạ` trong `#gym-set-logger`.
- **Tiện ích giá trị cao cho Chạy & Gym:**
  - **Đếm ngược 3-2-1 xuất phát** (có bíp + rung, chạm để hủy, công tắc bật/tắt ở tab `Giáo án`).
  - **Dinh dưỡng `TDEE` & `Macro`** (`Mifflin 1990` · `Morton 2018` · `ISSN 2017`).
  - **Giáo án chi tiết hơn**: từng buổi kèm **vùng nhịp tim `bpm`**, khởi động và thả lỏng.
  - **Phân tích nâng cấp**: thêm **7 thanh khối lượng cơ theo tuần (`≥10 hiệp/tuần`, Schoenfeld 2017)** tự cộng khi tick `✓` ở tab Gym + **5 vùng nhịp tim đích (`Tanaka 2001`: `208 − 0.7 × tuổi`)**.
- **Xếp hạng lột xác hiệu ứng động (`app/rank-fx.js`):**
  - 10 huy hiệu kim loại SVG từ **Nhập Môn** đến **Siêu Cấp Thần Thoại (Rồng Vàng)** với vòng hào quang conic xoay, tia sáng spark, quét sáng shimmer, hỗ trợ `prefers-reduced-motion`.
  - Chạm vào từng hàng trong **Bảng 10 Bậc Thể Hình** để xem thử huy hiệu & aura; có nút **`Về bậc của tôi`**.
- **Nguồn khoa học chuẩn mực (0 bịa đặt):** Mở rộng lên **27 công trình Google Scholar có mã DOI thật** + **18 repo GitHub**.

## 2. Kiểm chứng thực tế trên ổ `D:` & Google Hosting
- **Lỗi giao diện tự phát hiện & đã sửa ngay (`styles.css?v=25b`):**
  - Thẻ `#rank-hero-card` bị Flexbox ép chiều cao do `overflow: hidden` — đã thêm `flex-shrink: 0` + `flex-wrap: wrap` cho header để cả desktop & mobile không bị cắt dọc/ngang.
  - Dòng `#history-empty` bị tách dọc từng `<strong>` trong flex column — đã bọc trong `<span>` để hiển thị 1 dòng gọn gàng.
- `node --check`: sạch 100% · `node --test`: **29/29 pass** · **`0 node_modules`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):**
  - Kiểm chứng trình duyệt cả **`1280×800`** & **`390×844`**: Gym PPL (ảnh Bench Press / Pull-Up / Back Squat), 1RM badge, Giáo án TDEE/Macro & 27 DOI, Phân tích khối lượng cơ & HRmax 190 bpm (5 vùng Tanaka), Xếp hạng xem thử Bậc 10 Rồng Vàng không bị cắt — **`50/50` HTTP `200 OK`, `0` lỗi console / `0` lỗi network**.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (**`3.54 MB`**, `69` entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
