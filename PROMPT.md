# PROMPT: Moe Run v19 — Khai báo Chiều cao/Cân nặng lần đầu + Giáo án GYM bổ trợ (Google Scholar & GitHub) + Firebase Hosting

## 1. Mục tiêu
Bổ sung 3 nâng cấp lớn cho **Moe Run**: (1) **Hộp thoại khai báo Chiều cao / Cân nặng ngay lần đầu mở app** (`#dlg-onboarding`) tự tính **BMI + Tốc độ + Giáo án Gym phù hợp**; (2) **Giáo án GYM bổ trợ chạy bộ** chuẩn **Google Scholar** (3 chương trình, **Rest Timer `45–120s`**, checklist lưu offline); (3) **Sẵn sàng Web trên Google (`firebase.json`)** để chạy **Firebase Hosting + Đăng nhập Google thật**.

## 2. Ràng buộc bất biến
- **100% trên ổ `D:`**, 0 `node_modules`, chạy offline 100%, giữ toàn bộ 2 bản đồ Nha Trang & Buôn Ma Thuột (`24.981` đường & hẻm).
- Nâng `sw.js` lên `moe-run-offline-v19`, đóng gói lại `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/`.

## 3. Ưu tiên tránh xung đột
- Giữ nguyên toàn bộ test cũ (`RUNNING_LEVELS = 6`, `ZODIAC_RANKS = 12`), không làm phiền lại ở các lần mở sau (`moe_run_onboarded_v1`), không tự mở onboarding nếu đang khôi phục buổi chạy dở (`recoveredRun`).

## 4. Chức năng cốt lõi
- **Gym bổ trợ (`science.js`, Tab Giáo án):** 3 chương trình (`foundation`, `hybrid`, `power`) + `recommendGymProgram(profile)` dựa trên Blagrove (2018), Balsalobre-Fernández (2016), Lauersen (2014), Schoenfeld (2017) & tham khảo `wger-project/wger`, `yuhonas/free-exercise-db`.
- **Nguồn khoa học & GitHub:** mở rộng lên **19 công trình Google Scholar** và **12 repo GitHub**.
- **Onboarding lần đầu (`#dlg-onboarding`) + Rest Timer (`45s/60s/90s/120s`):** tính trực tiếp BMI/Easy/Tempo/Gym, bíp & rung khi hết giờ nghỉ giữa hiệp.
- **Sẵn sàng Google Firebase (`firebase.json`):** `public: "app"`, header cache tối ưu cho `sw.js` và `.json.gz`.

## 5. Tiêu chí nghiệm thu
- `node --check` sạch 100%, `node --test` pass 100% (`23/23` test).
- `moe-run-app.zip` chuẩn POSIX `/` (`BACKSLASH_COUNT=0`, `index.html` ở root).
- Trình duyệt `390×844`: `#dlg-onboarding` tự mở lần đầu, cập nhật BMI trực tiếp, Tab Giáo án hiện thẻ Gym + Rest Timer + 19 nguồn Scholar + 12 repo GitHub, `0` lỗi console/network.
- Cập nhật `HANDOFF.md` & `REPORT.md`, commit git local, gửi tóm tắt về Zalo Bot.
