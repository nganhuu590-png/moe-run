# Yêu cầu nâng cấp Moe Run v39 — Mượt Như Strava (60–120fps)

- **Gộp lệnh vẽ bản đồ GPU (`app/map.js`):** Gom toàn bộ đường phố theo tầng (`tier 0..6`), bờ biển, công viên, đảo vào 1 `beginPath()` + 1 `stroke()`/`fill()` duy nhất (14.015 lệnh → tối đa 7 lệnh/khung hình), tự giản lược nhẹ hẻm cấp 6 & nhãn khi đang vuốt nhanh rồi vẽ sắc nét ngay khi dừng.
- **Vật lý camera bản đồ chuẩn Strava:** Quán tính vuốt thả tay trượt êm, thu phóng đúng tâm 2 ngón tay & con trỏ chuột (`zoomAtScreen`), chạm đúp phóng to mượt (`double-tap`), `flyTo` cubic ease-out `280ms`, chấm GPS lướt mượt (`_gpsAnim` `320ms`).
- **Mở app & chuyển thành phố 0ms khựng + Cuộn 120fps (`app/app.js`, `app/styles.css`):** Dựng đồ thị A\* nền (`scheduleIdle`), `setTextFast` tránh vẽ lại DOM thừa, rung nhẹ xúc giác (`hapticTap`), bỏ `backdrop-filter: blur` trên thẻ cuộn `.glass-card`/`.gym-banner`, thêm `content-visibility: auto`, `overscroll-behavior-y: contain`, `tabular-nums`, chuyển tab mượt `150ms` & phản hồi chạm `scale(0.97)`.
- **100% offline trên ổ `D:`, `0 node_modules`, `CACHE_NAME = moe-run-offline-v39`, Android APK `v39`.**
