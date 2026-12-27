# BÁO CÁO — Moe Run `v38` (Vẽ Cung Bám Phố A*, Chỉ Đường Giọng Nói & Điểm Sẵn Sàng)

- **Web / PWA:** **`https://nganmoerun.web.app`** (`v38`, cache `moe-run-offline-v38`)
- **Android APK:** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v38-android.apk`**
- **Tính năng mới:**
  - `app/coach.js` + `map.js` (`screenToLatLng`, `setPlannedRoute`, `onTap`): tự vẽ cung chạy bám phố thực A\* offline tại NT & BMT (Hoàn tác / Khép vòng / GPX / Dẫn đường).
  - Chỉ đường từng khúc cua (`↱ Rẽ phải sau Xm`), đọc giọng nói tiếng Việt trước `40m`, cảnh báo lệch cung `> 38m`, tự bám phố cho cả 6 cung gợi ý.
  - `computeTrainingReadiness`: Điểm Sẵn Sàng (`0–100`), thời gian hồi phục (`giờ`), độ đều nhịp chạy (`CV%`) ngay đầu tab Phân tích.
- **Kiểm chứng:** `node --check` sạch 100% · `node --test`: **`42/42 pass`** · `0 node_modules` · 100% ổ `D:`.
