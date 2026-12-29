# BÁO CÁO — Moe Run `v43` (Chống Nhảy GPS, Bám Đường & Bảo Vệ Nhạc Nền)

- **Web / PWA:** **`https://nganmoerun.web.app`** (`v43`, cache `moe-run-offline-v43`)
- **Android APK:** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v43-android.apk`**
- **4 lỗi gốc đã xử lý tận gốc:**
  1. **Định vị nhảy / mất chấm:** Không ghi đè `lastPosition` bằng điểm rác trước khi lọc; bật `maximumAge: 0`; chốt xác nhận 2-điểm chống teleport (`>55m` trong `<10s`); lọc rác ngay trong `GpsForegroundService.kt`; mở biên `map.js` `0.14°`.
  2. **Không ăn theo đường khi đang chạy:** Thêm `OfflineRoadRouter.snapPoint()` kéo liên tục từng điểm 1Hz về tim đường + chốt điểm cuối A\* vào `matched.points[last]`.
  3. **Tắt máy không ăn theo đường:** Build router A\* ngay khi đang chạy/khôi phục (không đợi `scheduleIdle`), tăng `maxExpansions = 20000`, tự chạy `repairUnmatchedGaps()` khi mở máy và trước khi Lưu; cho phép đổi thành phố tự động cả khi đang chạy.
  4. **Nhạc bị nhỏ trên Android & iPhone:** `BackgroundKeepAlive` mặc định `musicSafe: true` (không chiếm Audio Focus / AVAudioSession); gom 5 `AudioContext` về `playSafeCueTone()` tự `ctx.close()`; `CadenceMetronome` & `GymTempoCoach` tự giải phóng `AudioContext`; thêm nút **`🎵 Giữ nhạc to`** (`#btn-music-safe`) và công tắc **`#inp-music-safe`**.
- **Kiểm chứng:** `node --check` sạch 100% · `node --test`: **`47/47 pass`** · `app/` **`2.55 MB`** · `0 node_modules` · 100% ổ `D:`.
