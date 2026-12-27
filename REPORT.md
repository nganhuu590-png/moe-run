# BÁO CÁO — Moe Run `v42` (Kho Máy Gym 48 Bài & Giáo Án 3 Nhánh)

- **Web / PWA:** **`https://nganmoerun.web.app`** (`v42`, cache `moe-run-offline-v42`)
- **Android APK:** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v42-android.apk`**
- **Kho Máy Gym (`app/gym-catalog.js`, tải lười `import()`):** **48 bài** phủ **6 nhóm thiết bị** (`Máy khối`, `Máy cáp`, `Máy Smith`, `Tạ đòn`, `Tạ đơn`, `Xà/Thân`) × 6 nhóm cơ, kèm cách chỉnh máy, máy thay thế khi đông & tìm kiếm tiếng Việt không dấu/có dấu.
- **Giáo án 3 nhánh:** `🏃 Chạy (6 cấp + chu kỳ 4 tuần)`, `🏋️ Chạy + Gym` (tách chân nặng khỏi ngày chạy nhanh/dài ≥48h, nút `Mở Gym →`), `⚙️ Gym theo máy` (3/4/5 buổi, nút `Mở máy →`).
- **Khoa học:** Nâng lên **`34`** công trình Google Scholar DOI (thêm Haugen 2023, Maeo 2021 & 2023, Llanos-Lagos 2024).
- **Dung lượng & tốc độ:** Tái sử dụng 50 ảnh Gym (**0 KB ảnh thêm**), `gym-catalog.js` chỉ `44 KB` (tải lười khi mở tab Gym/Giáo án), tổng `app/` **`2.54 MB`** (`+56 KB` so với `v41`), thêm `loading="lazy" decoding="async"` & `content-visibility: auto`.
- **Kiểm chứng:** `node --check` sạch 100% · `node --test`: **`46/46 pass`** · `0 node_modules` · 100% ổ `D:`.
