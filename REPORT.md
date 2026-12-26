# BÁO CÁO — Moe Run `v26` (Sửa Đăng Nhập Google · Diệt Xung Đột · Tinh Gọn Mạnh 5 Tab)

## 1. Sửa đăng nhập Google (`app/auth-sync.js`, `app/sw.js`, `firebase.json`)
- **Service Worker (`moe-run-offline-v26`):** bỏ qua hoàn toàn `/__/*` để không chặn `/__/auth/handler` và `/__/auth/iframe` của Firebase Auth.
- **Header `firebase.json`:** thêm `Cross-Origin-Opener-Policy: same-origin-allow-popups` trên `/` và `/index.html` (đã xác nhận trực tiếp HTTP `200`).
- **Tối ưu iPhone/Safari & Mobile:** tự dùng `authDomain: 'nganmoerun.web.app'` khi chạy trên `nganmoerun.web.app`; `signInWithPopup` tự dự phòng `signInWithRedirect` + `restoreGoogleSession()` khi popup bị chặn.
- **Cảnh báo WebView Zalo/App:** phát hiện Zalo/Facebook/TikTok/Instagram và nhắc mở bằng Safari/Chrome kèm nút **`Chép link`**.
- **Xử lý lỗi rõ ràng:** Việt hóa toàn bộ mã lỗi Firebase Auth; bỏ thông báo lỗi đỏ giả nếu Cloud Firestore chưa bật (`HTTP 403` → hiển thị êm trạng thái Google ✓, lưu cục bộ an toàn).
- **Xóa bỏ form cấu hình Firebase thủ công** trong `#dlg-account` cho gọn gàng.

## 2. Tinh gọn mạnh giao diện cả 5 tab
- **`🏃 Chạy`:** bỏ `#btn-all-routes` (🔥), bỏ chế độ `Ghost`, ẩn `#goal-explain-box` mặc định (chỉ hiện 1 dòng khi chọn mục tiêu khác `Tự do`).
- **`🏋️ Gym`:** bỏ mô hình 3D thô (`#btn-gym-mode`, `#btn-gym-angle`, `#gym-canvas`), giữ **50 ảnh người thật** + bản đồ cơ + `1RM` + ghi hiệp + đồng hồ nghỉ; gom khoa học PPL + khởi động 5p + 4 nguyên tắc vào **1 `<details>` đóng mặc định**.
- **`📋 Giáo án`:** bỏ ô đạm trùng lặp, rút gọn phụ đề từng buổi (`Nhịp tim Zx (bpm)`), gộp 5 vùng VDOT, Nhiệt độ·Nước·Gel, 3 Luật vàng + 18 giải thích viết tắt, và 27 nguồn DOI + 18 repo GitHub vào **4 `<details>` đóng mặc định**.
- **`📊 Phân tích`:** gộp biểu đồ 28 ngày vào thẻ `THỂ LỰC & MỆT MỎI` (còn 4 thẻ gọn); bỏ lưới nhiệt 16 tuần/Eddington và bỏ phần so sánh A vs B.
- **`🏆 Xếp hạng`:** thu gọn mặc định `Bảng 10 Bậc Thể Hình` + công thức tính điểm (giữ huy hiệu SVG động & chạm xem thử); bỏ nút `So sánh`, `Ghost`, `TCX` (chỉ giữ `Nhiệt`, `Thẻ`, `GPX`, `Xóa`).

## 3. Kiểm chứng thực tế trên ổ `D:` & Google Hosting
- `node --check`: sạch 100% · `node --test`: **`30/30 pass`** · **`0 node_modules`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):**
  - Header live: `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Cache-Control: no-cache`, HTTP `200`.
  - Trình duyệt **`1280×800` & `390×844`**: `#version-badge` là `v26`, đã xác nhận xóa sạch `#btn-all-routes`, `#gym-canvas`, `#chart-heatmap`, `#chart-splits`, `#inp-fb-apikey`; các mục `<details>` đóng gọn mặc định; `#rank-hero-card` gọn (`1083×224 px` desktop, không cắt viền trên mobile); hộp `Tài khoản` sạch đẹp — **`50/50` HTTP `200 OK`, `0` lỗi console / `0` lỗi network**, `0` tràn ngang.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (**`3.54 MB`**, `69` entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
