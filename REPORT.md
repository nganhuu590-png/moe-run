# BÁO CÁO — Moe Run `v19` (Khai báo Chiều cao/Cân nặng lần đầu · Giáo án GYM bổ trợ · 19 nguồn Google Scholar & 12 repo GitHub · Firebase Ready)

## 1. Tính năng mới đã hoàn thiện
- **Hộp thoại khai báo đầu vào lần đầu (`#dlg-onboarding`, `moe_run_onboarded_v1`):** tự mở 1 lần đầu nhập Tên, Thành phố (`Nha Trang / Buôn Ma Thuột`), Chiều cao (cm), Cân nặng (kg), Tuổi, Giới, Độ khó (`1–6`), Mục tiêu → xem trước tức thì **BMI, tốc độ Easy/Tempo & gợi ý Gym**; có nút **`Khai báo`** mở lại ở Tab `Giáo án`.
- **Giáo án GYM bổ trợ chạy bộ (`science.js`, Tab `Giáo án`):**
  - 3 chương trình khoa học: **Nền tảng & Chống chấn thương** (Lauersen et al., 2014), **Gym + Chạy Toàn Thân** (Schoenfeld et al., 2017 — hướng tới ≥10 hiệp/nhóm cơ/tuần), **Sức Mạnh Nặng & Plyometrics** (Blagrove et al., 2018; Balsalobre-Fernández et al., 2016 — cải thiện 2–8% Running Economy).
  - Mỗi bài có nhóm cơ, Hiệp × Lần, thời gian nghỉ & mẹo form; kèm **Đồng hồ nghỉ giữa hiệp (`Rest Timer`: `45s / 60s / 90s / 120s`)** có âm bíp + rung, checklist lưu `moe_run_gym_v1` (kèm sao lưu/khôi phục JSON).
- **Mở rộng trích dẫn:** **19 công trình Google Scholar** (+ Balsalobre-Fernández 2016, Blagrove 2018, Lauersen 2014, Schoenfeld 2017) & **12 repo GitHub** (+ `wger-project/wger`, `yuhonas/free-exercise-db`).
- **Sẵn sàng Web trên Google (`firebase.json`):** tạo sẵn cấu hình chuẩn Firebase Hosting (`public: "app"`, header cache tối ưu cho `sw.js` và `.json.gz`) để chạy web trên `https://<project>.web.app` + Google Sign-In & Firestore thật.
- **Nâng Cache & Đóng gói:** `sw.js` → **`moe-run-offline-v19`**; đóng gói lại `D:\appchaybo\moe-run-app.zip` (**`562.8 KB`**, 17 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).

## 2. Kiểm chứng trên ổ `D:`
- `node --check`: sạch 100% (`SYNTAX_OK`) · `node --test`: **23/23 pass** · **`0 node_modules`**.
- Trình duyệt `390×844` (`http://127.0.0.1:8080`): `#dlg-onboarding` tự mở lần đầu, nhập `175cm / 72kg` → cập nhật live `BMI 23.5` + gợi ý Gym; Tab `Giáo án` hiện 3 chương trình Gym & `Rest Timer` `45s` đếm ngược `00:45 → 00:44`; `<details>` hiện đủ **19 công trình Google Scholar** + **12 repo GitHub**; **0 lỗi console / 0 lỗi network** (`12/12` HTTP `200 OK`).
