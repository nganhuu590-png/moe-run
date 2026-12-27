# Yêu cầu Moe Run `v28` — Trọn Bộ 14 Tính Năng Mới (2, 3, 5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20)

## 1. Mục tiêu
Triển khai trọn bộ **14 tính năng thực chiến** cho cả **Web/PWA (`https://nganmoerun.web.app`)** và **App Android `.apk` (`MoeRun-v28-android.apk`)**, giữ giao diện gọn gàng (tính năng phụ đóng gọn trong `<details>`), `0 node_modules`, và **100% offline-first**.

## 2. Ràng buộc bất biến
- 100% lưu trên ổ `D:` (`D:\appchaybo\duanaaa\` & `D:\appchaybo\vietprompt\`), `0 node_modules`.
- Không thêm bất kỳ URL `https://` ngoài danh sách cho phép trong `app/` (100% offline integrity).
- Xóa cache cũ, nâng `CACHE_NAME` lên `moe-run-offline-v28`, `versionCode = 28`, `versionName = "28.0"`.
- Quy tắc bảo mật `firestore.rules` phải do subagent chuyên trách `firestore-rules-author` biên soạn.

## 3. Ưu tiên tránh xung đột
`(1) Offline 100% & GPS/APK ổn định` → `(2) Giao diện gọn, không nhồi chữ thừa` → `(3) Đủ 14 tính năng hoạt động thật & có unit test`.

## 4. 14 Chức năng cốt lõi
- **#2 Cung đường gợi ý sẵn (Nha Trang & BMT 3K/5K/10K)** vẽ vạch chỉ dẫn trên bản đồ offline.
- **#3 Bản đồ độ dốc & cảnh báo leo dốc** (`⚡` đổi chế độ `Tốc độ` → `Độ dốc` → `Tắt`, cảnh báo khi dốc ≥6%).
- **#5 Chế độ chạy máy không cần GPS** (`TreadmillPedometer` cảm biến bước chân + nút bước thủ công).
- **#10 Hẹn nhịp bíp Tempo (`2-1-1`, `3-1-1`, `1-1-3`) & tự nhảy bài Gym kế tiếp**.
- **#11 Hiệu ứng ăn mừng thăng hạng toàn màn hình** (`#rankup-overlay` SVG badge + sparks + âm thanh).
- **#12 Nhiệm vụ tuần (`Weekly Quests`)** — 3 thử thách reset Thứ 2, cộng điểm thưởng Thể hình.
- **#13 Huy chương thành tích (`Achievements`)** — 8 mốc huy chương sưu tầm.
- **#14 Nhật ký ảnh biến đổi vóc dáng (riêng tư 100% trong máy)** có thanh kéo so sánh Trước ↔ Sau.
- **#15 Xuất Sticker PNG nền trong suốt** (kèm tuyến chạy, chỉ số, bậc thể hình) để đăng Story Zalo/Facebook.
- **#16 Kiểm tra & tải bản APK mới ngay trong app Android** (`GitHub Releases android-latest`).
- **#17 Kết nối cảm biến nhịp tim Bluetooth (`BLE Heart Rate 0x2A37`)** đối chiếu trực tiếp 5 vùng nhịp tim Tanaka.
- **#18 Widget màn hình chính Android & thống kê trực tiếp trên thông báo khóa máy**.
- **#19 Đồng bộ đám mây 2 chiều Cloud Firestore** (`pullAccountFromCloud` + `syncAccountToCloud` + `firestore.rules`).
- **#20 Nút SOS khẩn cấp offline** gửi SMS kèm tọa độ GPS hiện tại cho người thân (không cần 4G/Wi-Fi).

## 5. Tiêu chí nghiệm thu
- `node --check` sạch 100%, `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` đạt **`32/32 pass`**, `0 node_modules`.
- Đóng gói `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/`, deploy **`https://nganmoerun.web.app`** (+ `firestore.rules` nếu API đã bật).
- Push `main` lên `https://github.com/nganhuu590-png/moe-run`, **GitHub Actions** build thành công **`MoeRun-v28-android.apk`**.
- Cập nhật `HANDOFF.md`, `REPORT.md`, kiểm chứng trình duyệt và gửi link APK + web về Zalo.
