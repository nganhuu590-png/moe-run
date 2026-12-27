# BÁO CÁO — Moe Run `v28` (14 Tính Năng Mới · Native Widget & Updater · Firestore Rules · Offline 100%)

## 1. Link web & App Android chính thức
- **Bản Web/PWA:** **`https://nganmoerun.web.app`** (Firebase Hosting, `v28`, cache `moe-run-offline-v28`)
- **Trang tải App Android `.apk` mới nhất:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**
- **Kho mã nguồn & CI/CD:** **`https://github.com/nganhuu590-png/moe-run`** (workflow tự build **`MoeRun-v28-android.apk`**)

## 2. Danh sách 14 tính năng đã hoàn thiện trong `v28`
- **#2 Cung đường gợi ý offline:** 6 tuyến (NT & BMT: 3 km / 5 km / 10 km) vẽ nét đứt xanh dẫn đường (`#sel-preset-route`).
- **#3 Màu độ dốc & cảnh báo dốc cao:** Nút `#btn-heatmap` xoay `Tốc độ` → `Độ dốc` → `Tắt`, cảnh báo khi dốc ≥6%.
- **#5 Máy chạy trong nhà (không cần GPS):** `TreadmillPedometer` đo bước theo chiều cao (`#btn-treadmill` + nút `#btn-treadmill-step`).
- **#10 Nhịp bíp Gym & tự chuyển bài:** `GymTempoCoach` phát tiếng bíp theo pha hạ–giữ–đẩy + `#inp-gym-autonext`.
- **#11 Thăng bậc toàn màn hình:** `#rankup-overlay` kèm huy hiệu SVG phát sáng & chuông chúc mừng.
- **#12 Nhiệm vụ tuần:** 3 nhiệm vụ reset Thứ 2 (`#weekly-quests-box`, tối đa +400 điểm thưởng).
- **#13 8 huy chương thành tích:** Mở khóa theo chạy bộ, Gym, BMI & bậc thể hình (`#achievements-grid`).
- **#14 Ảnh tiến độ riêng tư:** Lưu 100% trong máy (tối đa 12 ảnh nén 480px JPEG), thanh trượt so sánh Trước ↔ Sau.
- **#15 Sticker Story trong suốt PNG:** Nút `Sticker` xuất ảnh nền trong suốt gồm bản đồ tuyến, thông số & bậc thể hình.
- **#16 Kiểm tra bản APK mới trong app:** `MoeNativeGps.checkUpdate()` truy vấn GitHub Releases `android-latest` (`#btn-check-apk-update`).
- **#17 Cảm biến nhịp tim Bluetooth LE:** Parser GATT `0x180D / 0x2A37` (8-bit & 16-bit) phân loại vùng Tanaka 2001.
- **#18 Widget màn hình chính Android & thông báo trực tiếp:** `MoeRunWidgetProvider.kt`, `widget_moe_run.xml`, `ACTION_UPDATE_STATS`.
- **#19 Đồng bộ Cloud Firestore 2 chiều:** `pullAccountFromCloud()` + `syncAccountToCloud()` + **`firestore.rules`** bảo mật chặt chẽ (khóa theo UID, kiểm tra chính xác 21 trường `/users/{uid}` & 13 trường `/leaderboard/{uid}`).
- **#20 SOS Khẩn Cấp SMS offline:** `#dlg-sos` gửi tin nhắn SMS qua sóng di động kèm tọa độ GPS (`sms:` / `ACTION_SENDTO`).

## 3. Kiểm chứng kỹ thuật
- `node --check`: sạch 100% toàn bộ `app/*.js`.
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`32/32 pass`** (gồm test toàn vẹn offline không có URL ngoài trong `app/`).
- Gói nén dự phòng: `D:\appchaybo\moe-run-app.zip` (**`3.56 MB`**, `70` file, chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
- **`0 node_modules`** trên ổ `D:`.
