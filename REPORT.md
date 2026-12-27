# BÁO CÁO — Moe Run `v39` (Mượt Như Strava 60–120fps)

- **Web / PWA:** **`https://nganmoerun.web.app`** (`v39`, cache `moe-run-offline-v39`)
- **Android APK:** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v39-android.apk`**
- **Tối ưu cốt lõi:**
  - `app/map.js`: GPU batched `appendPoly` (tối đa 7 lệnh `stroke()` thay vì 14.015), quán tính vuốt trượt êm, focal-point pinch/wheel/double-tap zoom (`zoomAtScreen`), `flyTo` cubic ease-out, chấm GPS trượt mượt (`_gpsAnim`).
  - `app/app.js`: dựng đồ thị A\* nền (`scheduleIdle`), `setTextFast`, rung nhẹ (`hapticTap`), tắt double-tap zoom khi đang chấm điểm vẽ cung.
  - `app/styles.css`: bỏ `backdrop-filter` trên thẻ cuộn `.glass-card`/`.gym-banner`, thêm `content-visibility: auto`, `overscroll-behavior-y: contain`, `tabular-nums`, chuyển tab `150ms` GPU & `scale(0.97)` khi nhấn.
- **Kiểm chứng:** `node --check` sạch 100% · `node --test`: **`43/43 pass`** · `0 node_modules` · 100% ổ `D:`.
