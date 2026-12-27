# BÁO CÁO — Moe Run `v34` (Chạy Nền Liên Tục Khi Tắt Máy & Bù Quãng Đường Tự Động)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v34`, cache `moe-run-offline-v34`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk`:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Thay đổi chính
- **Tự tiếp tục chạy không cần bấm lại (`autoContinue`):** Lưu `wasRunning` & `savedAtWall` (cả trên `pagehide`, `beforeunload`, `visibilitychange`). Khi mở lại Chrome/máy, app tự cộng đúng thời gian trôi qua và tiếp tục chạy — chỉ dừng khi bấm **`KẾT THÚC`** (hoặc `TẠM DỪNG`).
- **Bù quãng đường khi mở lại máy:** Khi khoảng cách giữa 2 điểm GPS ≥10s, cho phép sai số `≤75m` (giữ chặn spike `>12 m/s`) để chốt GPS đầu tiên khi bật lại màn cộng đúng quãng đường đã di chuyển.
- **MediaSession trực tiếp trên màn hình khóa Chrome/Safari:** `BackgroundKeepAlive.updateStats()` cập nhật `km`, `thời gian`, `pace` mỗi 2s.
- **Native Android `GpsForegroundService.kt`:** Tự tích lũy `nativeDistanceM` khi WebView ngủ + trả về `START_REDELIVER_INTENT`.
- **Hướng dẫn Google Chrome (iPhone & Android):** Bổ sung vào `#dlg-gps-help`.

## 3. Kiểm chứng
- `node --check` sạch 100% · `node --test`: **`38/38 pass`** · **`0 node_modules`**.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (72 file, chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
