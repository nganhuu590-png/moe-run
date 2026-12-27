# Yêu cầu nâng cấp Moe Run v35

- **Nguồn báo cáo thực tế:** Người dùng vừa đi chạy ngoài trời về phát hiện khi tắt màn hình điện thoại thì ứng dụng nối **đường thẳng** cắt qua nhà thay vì đi đúng con đường thực tế đã chạy, dẫn tới thiếu quãng đường (km).
- **Giải pháp toàn diện 3 lớp (100% offline trên ổ `D:`, `0 node_modules`):**
  1. **Offline A* Road-Graph Matcher (`app/router.js`):** Xây dựng đồ thị đường phố vô hướng trực tiếp từ bản đồ vector OSM offline có sẵn (`nhatrang-map.json.gz` & `bmt-map.json.gz`), tham khảo kiến trúc mã nguồn mở GitHub (`abrensch/brouter`, `osmandapp/OsmAnd`, `OpenTracksApp/OpenTracks`, `FitoTrack`). Khi có khoảng đứt GPS (`gap >= 8s` hoặc khoảng nhảy `>= 35m`), tự động chạy A* tìm đường phố thực nối giữa 2 điểm, chèn đủ khúc cua và cộng **đúng quãng đường thực (km)** thay vì đường chim bay.
  2. **Sửa cả buổi chạy cũ trong Lịch sử:** Bổ sung nút **`Khớp đường`** trên từng buổi chạy GPS trong Lịch sử để tái tạo lại đường cong theo phố thực, tính lại km, pace, tốc độ TB, calo và rTSS.
  3. **Phòng ngừa từ gốc (Web iPhone/Chrome + Native Android APK v35):**
     - Web (iPhone Safari / Google Chrome): Nổi bật nút **`🔒 Bỏ túi`** (khóa đen tuyền OLED giữ `WakeLock` + tiết kiệm pin tối đa) và giải thích trung thực giới hạn phần cứng iOS khi bấm nút nguồn.
     - Native Android APK (`v35`): Nâng cấp `GpsForegroundService.kt` lưu bền bộ đệm tọa độ xuống đĩa (`gps_fix_buffer.jsonl`, tối đa 14.400 điểm ~4 giờ) chống mất khúc cua khi Android giải phóng WebView lúc tắt màn hình, và thêm quyền + nút **`🔋 Tắt tối ưu pin Android`** (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`).
- **Ràng buộc:** 100% lưu trên ổ `D:`, `0 node_modules`, không URL ngoài không nằm trong allowlist `v13`, precache `./router.js` và nâng `CACHE_NAME` lên `moe-run-offline-v35`, mọi từ viết tắt tiếng Việt dễ hiểu.
