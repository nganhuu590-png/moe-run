# BÁO CÁO — Moe Run `v36` (Độ Chính Xác GPS & Khớp Đường Tối Đa)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v36`, cache `moe-run-offline-v36`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk` (`v36`):** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v36-android.apk`**
- **Trang Releases mới nhất:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. 5 nâng cấp độ chính xác `v36`
- **HMM Multi-Candidate Top-4 A\* & Chiếu vuông góc (`app/router.js`):** Theo Newson & Krumm (2009). Bắt chính xác hình chiếu vuông góc `< 0.1m` trên từng đoạn đường (hết lỗi quay đầu thừa mét), xét Top-4 cạnh đường gần điểm đầu/cuối với phạt emission + hướng chạy (`prevBearingDeg`). Đã vượt qua bài test ngõ cụt khó nhất tại TP. Buôn Ma Thuột (`12.6797,108.0447 → 12.6852,108.0410`).
- **Adaptive Corner-Preserving Kalman (`app/tracker.js`):** Mở băng thông khi cua gấp `>= 35°` (giữ đúng góc 90°) và siết lọc khi đứng yên (`< 0.7 m/s`, `distM < 1.2m`) theo Ranacher et al. (2016).
- **Cộng dốc 3D & Hạ ngưỡng khớp trực tiếp (`25m / 7s`):** Cộng `Math.hypot(distM, dEle)` khi leo dốc thật (độ dốc `<= 35%`, `|dEle| >= 1.5m`) và tự khớp A\* sát hơn.
- **Lọc gai GPS 1 điểm & Thẻ độ chính xác (`cleanTrackOutliers`, `evaluateTrackPrecision`):** Hiển thị độ tin cậy (`%` + `±m`) trên từng buổi chạy trong Lịch sử.
- **Android APK `v36` GNSS 1Hz thật (`GpsForegroundService.kt`, `MainActivity.kt`):** Ghi 1Hz `minDistance = 0f`, loại bỏ vị trí cũ `> 5s`, đếm số vệ tinh thật qua `GnssStatus.Callback` và hiện trực tiếp trên badge GPS (`🛰️ X · ±Ym`).

## 3. Kiểm chứng
- `node --check` sạch 100% toàn bộ `app/*.js`.
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`40/40 pass`**.
- `SCIENTIFIC_REFERENCES`: **30 bài báo** uy tín (bổ sung Newson & Krumm 2009 + Ranacher et al. 2016).
- **`0 node_modules`**, 100% ổ `D:`.
