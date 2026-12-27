# Moe Run v41 — Gỡ sạch xung đột & Tối ưu dung lượng nhẹ

## Yêu cầu người dùng
> `[Zalo-Gọn ≤4 ý, chính xác, không lặp code/log dài] Tui muốn phần mềm không có xung đột và nhẹ cài nào giữ giữ nào không cần bỏ`

## Mục tiêu kỹ thuật v41
1. **Diệt sạch 5 lỗi/xung đột runtime thực tế:**
   - Định nghĩa hàm `speakVi(text, { cancel = true } = {})` (chống `ReferenceError` khi nhắc phân đoạn & dẫn đường rẽ trái/phải), gộp 3 đoạn `speechSynthesis` trùng lặp (`announceSplit`, `announceGoalMilestone`, `announceIntervalPhase`).
   - Sửa `map.clearOverlays({ keepPlanned = false } = {})` và `startRunImmediate()` để không xóa mất tuyến dẫn đường (`activeNavRoute`) khi bấm Bắt đầu chạy; tự tắt `routePlanMode`, dừng replay & ẩn `reviewBanner`/`btnReplayRoute`.
   - Sửa `loadOfflineCity()` khi đổi thành phố lúc `idle`: xóa tuyến dẫn đường/overlay cũ, đặt lại `liveSegmentState = null`, ẩn banner phân đoạn/replay và vẽ lại danh sách phân đoạn (`renderSegmentsCard()`).
   - Loại trừ xung đột chế độ: bật Máy chạy (`btnTreadmill`) thì xóa dẫn đường/phân đoạn/replay; bấm vẽ kiểm chứng (`btnDrawProofMap`), so sánh (`btnCmpMap`), hoặc xem phân đoạn thì dừng replay & dọn `activeReviewRun`.
   - Đồng bộ đăng nhập Google (`v29`): giữ `el.accLocalForm.hidden = true` cố định trong `openAccountDialog()`.
2. **Giảm ~50% dung lượng gói web/APK (`~4.38 MB` → `~2.1–2.3 MB`):**
   - Nén 50 ảnh Gym (`app/assets/gym/*.jpg`) từ `850×567` (~3.11 MB) xuống `480×320` sắc nét cho màn hình điện thoại (giữ định dạng JPEG hợp lệ `0xFF 0xD8`, mỗi ảnh `> 5000 B`).
   - Xóa CSS chết `.acc-local-form*` và `.gym-canvas*` trong `app/styles.css`.
3. **Tinh gọn thanh công cụ màn hình Chạy (`#run-tools-bar`):**
   - Giữ nổi các nút cốt lõi: `📍 Bật GPS`, `🧭 Vẽ cung`, `🔬 Kiểm chứng`, `⚙️ Thêm`, `+1 bước` (khi bật máy chạy), `SOS`.
   - Thu gọn công cụ phụ (`#sel-preset-route`, `#btn-treadmill`, `#btn-ble-hr`) vào `#run-extra-tools` (`hidden` mặc định, bật/tắt bằng `⚙️ Thêm`).
4. **Nâng phiên bản đồng bộ `v41`:** `sw.js`, `index.html`, `admin.html`, Android `versionCode = 41` / `versionName = "41.0"`, workflow `45 checks`, thêm kiểm thử `v41`, đóng gói `moe-run-app.zip`, triển khai Firebase Hosting (`https://nganmoerun.web.app`), cập nhật `HANDOFF.md` & `REPORT.md`, commit/push `main`, kiểm tra live & báo Zalo.
