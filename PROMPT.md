# Yêu cầu nâng cấp Moe Run v36 — Độ Chính Xác Tối Đa (HMM Multi-Candidate A* + Adaptive Kalman + GNSS 1Hz)

- **Yêu cầu người dùng:** Cần độ chính xác đo quãng đường (km) và vẽ đường chạy **chính xác nhất**, xử lý kỹ các tình huống cua gấp 90°, ngõ cụt, nhiễu đứng yên đèn đỏ, gai GPS 1 điểm và dốc.
- **Cơ sở khoa học & mã nguồn mở:** Newson & Krumm (2009, ACM SIGSPATIAL — HMM Map Matching), Ranacher et al. (2016, IJGIS — GPS Distance Overestimation), Paziewski et al. (2019 — Smartphone GNSS), `OpenTracks`, `FitoTrack`, `BRouter`, `GraphHopper`.
- **5 nâng cấp kỹ thuật chính (100% offline trên ổ `D:`, `0 node_modules`):**
  1. **Chiếu vuông góc lên đoạn đường + Multi-Candidate Top-4 A\* (`app/router.js`):** Khử hoàn toàn sai số quay ngược về đầu đỉnh khi snap; xét đồng thời Top-4 cạnh đường quanh điểm đầu & điểm cuối có phạt emission + hướng chạy (`prevBearingDeg`) để thoát bẫy ngõ cụt.
  2. **Lọc gai GPS (`cleanTrackOutliers`) & Chấm điểm độ chính xác (`evaluateTrackPrecision`):** Hiển thị minh bạch độ tin cậy từng buổi chạy (`%` + `±m` + cảnh báo đoạn đứt sóng).
  3. **Adaptive Corner-Preserving Kalman + Chống trôi đứng yên + Cộng dốc 3D (`app/tracker.js`):** Cua gấp `>= 35°` tự mở `qEff` không cắt góc; đứng yên (`< 0.7 m/s`) tự siết chống cộng nhích mét; cộng `Math.hypot(distM, dEle)` khi chạy dốc thật.
  4. **Hạ ngưỡng khớp đường thực xuống `25m / 7s`** và bổ sung 2 bài báo gốc vào `SCIENTIFIC_REFERENCES` (30 bài).
  5. **Native Android APK `v36` (GNSS 1Hz thật):** `requestLocationUpdates(GPS_PROVIDER, 1000L, 0f)`, lọc bỏ vị trí cache cũ `> 5s`, đếm số vệ tinh thật qua `GnssStatus.Callback`, truyền `"sat"` lên giao diện.
