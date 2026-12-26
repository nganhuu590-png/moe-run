# BÁO CÁO — Moe Run `v22b` (5 Tab Rõ Ràng · Gym 3D Studio Xoay 360° · Responsive Máy Tính & Điện Thoại · Vá Triệt Để Cache)

## 1. Tính năng nâng cấp & bản vá cache đã hoàn thiện
- **Phát hiện & vá triệt để lỗi cache khiến web hiện bản cũ:**
  - Nguyên nhân: Firebase Hosting mặc định cache `.css`/`.js` 1 giờ (`max-age=3600`), khiến trình duyệt từng mở `v21` vẫn giữ `styles.css`/`app.js`/`gym-visual.js` cũ dù `index.html` đã lên bản mới.
  - Bản vá: thêm `Cache-Control: no-cache` trong `firebase.json` cho `**/*.@(html|js|css|webmanifest)`, ép `new Request(url, { cache: 'reload' })` khi cài `sw.js` (`moe-run-offline-v22b`), thêm query `?v=22` cho `styles.css`/`app.js`, và tự làm mới an toàn khi `controllerchange`.
- **5 Tab rõ ràng & Responsive Máy tính (`1280×800`) + Điện thoại (`390×844`):**
  - Tách riêng Tab **`Gym 3D`** (`#tab-gym`, `#view-gym`) rộng rãi, dễ bấm thấy ngay.
  - Mở rộng `.app-shell` lên `max-width: 1120px` trên máy tính: Tab **`Chạy`** bố cục 2 cột (Bản đồ trái / Chỉ số phải), Tab **`Gym 3D`** sân khấu lớn `310px` + danh sách bài 2 cột.
  - Mobile `390×844`: thu gọn badge `v22` trên topbar (không chạm nút `THỬ`), 5 tab dưới nằm gọn 1 hàng (`78×50px`).
- **Gym 3D Studio & Xoay 360° (`app/gym-visual.js`):**
  - Thân xám titan/graphite có ánh sáng 3 điểm studio, dải định hướng mặt nhìn (visor), vùng cơ chính đỏ crimson / cơ phụ hổ phách tinh tế, **kéo xoay 360° trực tiếp bằng chuột/ngón tay** (`rotateBy`), giữ nguyên 3 nút góc nhanh (`3/4 | Ngang | Trước`).
  - Việt hóa toàn bộ **17 bài Gym** (tiếng Việt dễ hiểu trước + tên quốc tế trong ngoặc).
- **Mở sẵn thông tin quan trọng:** Bảng **10 Bậc Thể Hình Siêu Cấp** & **Bảng Xếp Hạng trực tiếp** (Tab **`Xếp hạng`**) và **18 Giải thích viết tắt** (Tab **`Giáo án`**) đều mở sẵn để thấy ngay.

## 2. Kiểm chứng thực tế
- `node --check`: sạch 100% · `node --test`: **26/26 pass** · **`0 node_modules`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):**
  - `HEAD` verify: `styles.css?v=22`, `app.js?v=22`, `sw.js` đều trả **`Cache-Control: no-cache`** (`HTTP 200`).
  - Trình duyệt **`1280×800` & `390×844`**: kiểm chứng trực tiếp Tab `Chạy`, Tab `Gym 3D` (mô hình 3D studio + `Kéo để xoay 360°` + bản đồ cơ `TRƯỚC / SAU`), Tab `Xếp hạng` (`10 Bậc Thể Hình Siêu Cấp` mở sẵn + Bảng xếp hạng trực tiếp) — **`37/37` HTTP `200 OK`, `0` lỗi console / `0` uncaught / `0` lỗi network**.
- Gói dự phòng: `D:\appchaybo\moe-run-app.zip` (`580.9 KB`, 18 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
