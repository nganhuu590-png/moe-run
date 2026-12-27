# Yêu cầu nâng cấp Moe Run v38 — Tự Vẽ Cung Đường Theo Phố Thực A* + Chỉ Đường Giọng Nói + Sẵn Sàng & Hồi Phục (Garmin/Coros)

- **Chạm bản đồ tự vẽ cung chạy bám phố thực A\* (`app/coach.js` + `app/map.js`):** Chọn 2+ điểm trên bản đồ Nha Trang / Buôn Ma Thuột → máy tự uốn theo từng góc phố/hẻm thực bằng A\* offline, báo km thực, thời gian dự kiến, calo, số khúc cua; hỗ trợ Hoàn tác, Khép vòng, xuất GPX.
- **Chỉ đường từng khúc cua & cảnh báo lệch cung:** Thanh chỉ dẫn `↱ Rẽ phải sau 60m`, đọc giọng nói tiếng Việt trước khúc cua (`<= 40m`), cảnh báo lệch cung (`> 38m`); tự động uốn bám phố thực cho cả 6 cung gợi ý có sẵn.
- **Điểm Sẵn Sàng Tập Luyện (0–100) + Đồng hồ hồi phục (giờ) + Độ đều nhịp chạy (`Consistency %`):** Hiển thị ngay đầu tab Phân tích dựa trên Banister TSB, Gabbett ACWR, giờ nghỉ sau buổi chạy gần nhất, RPE & khối lượng Gym.
- **100% offline trên ổ `D:`, `0 node_modules`, precache `./coach.js`, `CACHE_NAME = moe-run-offline-v38`, Android APK `v38`.**
