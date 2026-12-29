# Moe Run v43 — Chống Nhảy GPS, Bám Đường Liên Tục Kể Cả Tắt Máy & Bảo Vệ Nhạc Android/iPhone

## Yêu cầu người dùng
> nãy tui chạy bộ bị lỗi đang chạy xong nó định vị lung tung nó nhay mất tích , và ko ăn theo đường tui đi, tui đi tắt điện thoại nó ko ăn theo đường, tui nghe nahcj bằng đt anroi và iphne tiếng nhạc nghe nhỏ sửa lại và nâng cấp tránh xung đột

## Mục tiêu kỹ thuật v43
1. **Diệt lỗi định vị nhảy lung tung / mất tích chấm GPS:**
   - Không ghi đè `this.lastPosition` trước khi `ingestSample()` kiểm duyệt (ngăn tín hiệu rác ±150m làm nhảy chấm bản đồ).
   - Bật `maximumAge: 0` lấy định vị vệ tinh tươi mới; thêm chốt xác nhận **2-điểm chống teleport** (`>55m` trong `<10s` phải chờ điểm thứ 2 xác nhận).
   - Siết sai số khi đang chạy & khi mở lại máy (`55m`), mở rộng biên giữ bám tâm bản đồ `map.js` (`0.14°`) và không tự tắt `followGps` vĩnh viễn khi gặp nhiễu tạm thời.
   - `GpsForegroundService.kt`: lọc bỏ định vị trạm BTS sai số lớn & bước nhảy tốc độ ảo trước khi lưu vào `gps_fix_buffer.jsonl`.
2. **Bám sát con đường thực liên tục (`app/router.js` + `app/tracker.js`):**
   - Thêm hàm **`OfflineRoadRouter.snapPoint()`** kéo từng điểm GPS 1Hz lệch vỉa hè/nhà cao tầng về đúng tim đường gần nhất (ưu tiên liên tục cùng cạnh `prevEdgeIdx` & cùng hướng chạy `prevBearingDeg`).
   - Tăng `maxExpansions = 20000` khi khớp A\* cho các đoạn tắt máy dài 2–5 km, đồng thời chốt điểm cuối về đúng `matched.points[last]` (không ghi lại điểm thô lệch đường).
3. **Tắt điện thoại vẫn ăn theo đường thực:**
   - Xây dựng `OfflineRoadRouter` **ngay lập tức** khi đang chạy hoặc khôi phục buổi chạy (không đợi `scheduleIdle`).
   - Gọi `tracker.repairUnmatchedGaps(router)` tự động khi mở lại màn hình (`visibilitychange`), khi gắn router, và trước khi bấm **Lưu buổi chạy**.
   - Cho phép tự nhận diện đổi thành phố cả khi đang chạy (không làm mất `tracker.points`).
4. **Sửa lỗi làm nhỏ nhạc trên Android & iPhone (Spotify, YouTube, Apple Music, Zing):**
   - `BackgroundKeepAlive` mặc định bật **`musicSafe: true`** (không phát WAV câm, không chiếm `mediaSession.playbackState = 'playing'`).
   - Gom 5 chỗ `new AudioContext()` rò rỉ trong `app.js` về 1 hàm **`playSafeCueTone()`** duy nhất có tự `ctx.close()`; `CadenceMetronome.stop()` & `GymTempoCoach.stop()` tự đóng/tạm dừng `AudioContext`.
   - Thêm nút **`🎵 Giữ nhạc to`** (`#btn-music-safe`) và công tắc **`#inp-music-safe`** (mặc định **BẬT**).
5. **Đồng bộ `v43`:** `sw.js`, `index.html`, `admin.html`, Android `versionCode = 43` / `versionName = "43.0"`, workflow `47 checks`, `47/47` test pass, `moe-run-app.zip`, Firebase Hosting (`https://nganmoerun.web.app`), `HANDOFF.md` & `REPORT.md`, commit/push `main`, kiểm tra live & báo Zalo.
