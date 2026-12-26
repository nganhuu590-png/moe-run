# BÁO CÁO — Moe Run `v23` (Đăng Nhập Google Thật · Cân Đo 1–3 Tháng · Giải Thích Mục Tiêu Chạy · Gym 3D Hevy/MuscleWiki · 22 Công Trình Google Scholar & 18 Repo GitHub)

## 1. Tính năng mới đã hoàn thiện
- **Đăng nhập Google thật ngay trên dự án `nganmoerun` (`AUTH_EXIT=0`):**
  - Tạo Firebase Web App `Moe Run` (`appId: 1:476646623493:web:32a1c0eb1cfaac57974f6c`), nhúng sẵn `DEFAULT_FIREBASE_CONFIG` vào `app/auth-sync.js`, bật **Google Sign-In** qua `firebase deploy --only auth`.
  - Hộp thoại chào mừng `#dlg-onboarding` thiết kế 2 bước: **Bước 1 — Đăng nhập bằng Google** (kèm `Dùng tạm Offline`) & **Bước 2 — Chỉ số cơ thể & chu kỳ cân lại (1 hoặc 3 tháng)**.
- **Theo dõi Cân nặng & Chiều cao định kỳ 1–3 tháng (`recordBodyCheckIn`):**
  - Lưu lịch sử đo (`bodyLog`), tự nhắc khi quá 30 ngày / 90 ngày (`#body-recheck-banner`), và **tự động tính lại** tốc độ chạy, calo, lượng đạm (`1.62 g/kg/ngày` — Morton et al., 2018), giáo án Gym & mức tạ khởi điểm (`computeSuggestedGymLoad`).
- **Giao diện Chạy rõ ràng + hộp giải thích tức thì (`#goal-explain-box`):**
  - Đổi tên rõ ràng: `Tự do`, `3 km`, `5 km`, `10 km`, `21 km`, `30 phút`, `Dẫn tốc`, `Biến tốc 5×1p (HIIT)`, `400m×6 vòng`, `Chạy 3p/Đi 1p`. Chọn mục tiêu nào hiện ngay giải thích tiếng Việt ngắn gọn bên dưới.
- **Tab `🏋️ Gym 3D` chuẩn app Gym chuyên nghiệp (Hevy / Strong / MuscleWiki / openGym):**
  - 5 tab có icon cực nổi bật (`🏃 Chạy` · `🏋️ Gym 3D` · `📋 Giáo án` · `📊 Phân tích` · `🏆 Xếp hạng`).
  - Bộ lọc nhóm cơ (`Tất cả | Đùi & Mông | Bắp chân | Cơ bụng lõi | Thân trên`), sân khấu 3D studio xoay 360°, bản đồ cơ `TRƯỚC / SAU`.
  - **Bảng ghi hiệp & mức tạ theo cân nặng (`#gym-set-logger`)**: sửa kg/lần, tick `✓` tự tính tổng tạ `Volume kg` và tự chạy đồng hồ nghỉ hiệp.
  - Khung **KHOA HỌC THỂ HÌNH (ACSM · NSCA · GOOGLE SCHOLAR)** với **22 công trình Google Scholar có mã DOI thật** (+ ACSM 2009 `DOI: 10.1249/MSS.0b013e3181915670`, Morton 2018 `DOI: 10.1136/bjsports-2017-097608`, Grgic 2018 `DOI: 10.1007/s40279-017-0788-x`) & **18 repo GitHub** (+ `alexpcosta/opengym`, `skulptapp/skulpt`, `InlitX/GymMane`).
- **Vá triệt để cache:** `firebase.json` trả **`Cache-Control: no-cache`** cho cả `/`, `/index.html`, `*.js`, `*.css`, `/sw.js`; `sw.js` → **`moe-run-offline-v23`**; `?v=23`.

## 2. Kiểm chứng thực tế
- `node --check`: sạch 100% · `node --test`: **27/27 pass** · **`0 node_modules`**.
- **Google Firebase Hosting (`https://nganmoerun.web.app`):**
  - `HEAD` verify: cả **5/5 endpoint** (`/`, `/index.html`, `/styles.css?v=23`, `/app.js?v=23`, `/sw.js`) đều trả **`200 CC=no-cache`**.
  - Trình duyệt **`1280×800` & `390×844`**: kiểm chứng `#dlg-onboarding`, `#goal-explain-box` (`HIIT 5×1p` & `400m×6 vòng`), Tab `🏋️ Gym 3D` (bộ lọc cơ + 3D + bản đồ cơ + `#gym-set-logger` tick hiệp 1 → `Tổng tạ: 120 kg`, nghỉ hiệp tự đếm `00:35` + `#gym-science-box`) — **`36/36` HTTP `200 OK`, `0` lỗi console / `0` uncaught / `0` lỗi network**.
- Gói dự phòng: `D:\appchaybo\moe-run-app.zip` (`587.7 KB`, 18 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
