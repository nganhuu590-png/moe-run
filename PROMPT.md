# Moe Run v34 — Tắt Màn Hình / Tắt Máy Vẫn Chạy Liên Tục & Bù Quãng Đường Tự Động (Google Chrome + APK)

## Yêu cầu người dùng
- Đang dùng **Google (Chrome)** để xài app → tối ưu cho Chrome & APK: **tắt điện thoại / tắt màn hình vẫn tiếp tục chạy cho tới khi bấm `KẾT THÚC`**, và **khi mở lại phải giữ/bù đúng quãng đường**.

## Thay đổi chính (`v34` / `moe-run-offline-v34`)
1. **Tự tiếp tục chạy (`autoContinue: true`) khi tắt máy / đóng tab (`tracker.js`, `app.js`):**
   - `serializeState()` lưu `wasRunning` và `savedAtWall`.
   - `restoreState(saved, { autoContinue: true })` cộng đúng khoảng thời gian tắt máy vào `elapsedMs`, giữ nguyên `lastAccepted.ts` và tự chạy tiếp (`state === 'running'`) trừ khi trước đó người dùng bấm `TẠM DỪNG`.
2. **Bù quãng đường ngay khi mở lại máy (`ingestSample`):**
   - Sau khoảng ngưng nền ≥10s, tạm nới sai số `maxAccuracyM` lên `75m` (vẫn chặn spike `>12 m/s`) để chốt GPS đầu tiên khi mở khóa lập tức cộng đúng quãng đường đã chạy.
3. **Thống kê trực tiếp trên màn hình khóa Google Chrome (`BackgroundKeepAlive.updateStats`):**
   - Cập nhật `navigator.mediaSession.metadata` mỗi 2s với `km`, `thời gian`, `pace`.
4. **Native Android `GpsForegroundService.kt` tự cộng quãng đường & chống kill nền:**
   - Tự tích lũy `nativeDistanceM` ngay trong Foreground Service kể cả khi WebView ngủ, tự cập nhật notification `Moe Run · X.XX km (HH:MM:SS)`, đổi trả về `START_REDELIVER_INTENT`.
5. **Hướng dẫn Google Chrome (iPhone & Android):**
   - Bổ sung mục **🌐 Google Chrome** trong `#dlg-gps-help` (quyền Vị trí + Pin Không hạn chế).
- Bump `v34` trên Web, SW, Admin, Android APK (`versionCode = 34`) và GitHub Actions (`38` tests).
