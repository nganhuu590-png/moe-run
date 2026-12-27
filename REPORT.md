# BÁO CÁO — Moe Run `v37` (Siêu Cấp & Trung Tâm Kiểm Chứng Trực Quan 100% Offline)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v37`, cache `moe-run-offline-v37`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk` (`v37`):** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v37-android.apk`**
- **Trang Releases mới nhất:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Hạng mục nâng cấp chính
- **Phòng Kiểm Chứng Trực Quan 100% Offline (`app/proof.js`, `#dlg-proof-lab`):** 3 tab (`6 bài kiểm chứng`, `📡 Sóng GPS trực tiếp`, `∑ Công thức thay số`). Tự chạy thật trên máy và hỗ trợ **`map.setProofOverlay()`** vẽ trực tiếp đường chim bay đỏ nét đứt vs đường phố thực A\* Neon Volt lên bản đồ Nha Trang / Buôn Ma Thuột.
- **Kiểm toán GPS trực tiếp (`gpsAudit` trong `tracker.js`):** Theo dõi điểm nhận/thô, số gai/nhiễu đã lọc, lần chặn trôi đứng yên, `+m` đường cong A\* & `+m` dốc 3D; lưu `rec.audit` vào từng buổi chạy.
- **Chi tiết buổi chạy siêu cấp (`#dlg-run-detail`, `drawRunProfileChart`):** Biểu đồ tốc độ + cao độ, split từng km (đánh giá Negative Split / Even / Positive Split), phân bổ 5 vùng VDOT (`E/M/T/I/R`), kiểm toán GPS, công thức thay số cá nhân hóa, xuất GPX / Garmin TCX / Thẻ PNG.
- **Analytics Pro Dashboard:** Lịch nhiệt 16 tuần + Streak + Eddington (`E`), so sánh 2 buổi chạy A vs B (split chart + chồng bản đồ), lập chiến lược chia Pace Negative-Split & nạp nước/gel khi chạm dự đoán 5K / 10K / 21K / 42K.
- **Vệ sinh & Đồng bộ:** Precache `./proof.js`, nâng `CACHE_NAME` lên `moe-run-offline-v37`, sửa `v34` cũ trong `#dlg-install`, sửa `28` → `30 công trình Google Scholar DOI`, nâng Android APK lên `versionCode = 37`.

## 3. Kiểm chứng
- `node --check` sạch 100% mọi file `app/*.js`.
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`41/41 pass`** (cả 2 bản đồ thật NT & BMT đều đạt **`6/6`** bài kiểm chứng trực quan!).
- **`0 node_modules`**, 100% ổ `D:`.
