# Yêu cầu Moe Run `v20` — Bảng Xếp Hạng Thể Hình, Bỏ Giày Chạy Bộ & Sân Khấu 3D Gym + Bản Đồ Cơ

## Mục tiêu
1. **Bỏ hoàn toàn tính năng Giày chạy bộ (`GIÀY CHẠY BỘ`)** và các thành phần thừa:
   - Xóa sạch HTML, CSS, JS, hàm CRUD giày, dropdown chọn giày khi kết thúc chạy, cột `Giay` trong CSV, và field `shoes`/`shoeName` trong JSON backup & cloud sync.
   - Tự động xóa khóa cũ `moe_run_shoes_v1` trong `localStorage` qua `migrateLegacyStorage()`.
2. **Nâng cấp Bảng Xếp Hạng thành Bảng Xếp Hạng Thể Hình (`Physique Leaderboard`)**:
   - Kết hợp Chạy bộ (km + giờ + Rank 12 Con Giáp 🐭 Chuột → 🐉 RỒNG) + Gym (số bài hoàn thành + số buổi Gym đã log) + điểm thưởng BMI châu Á.
   - Minh bạch công thức: `physiqueScore = cardioScore + gymScore + bmiBonus`.
   - Hiển thị 3 bộ lọc xếp hạng trong hộp thoại Tài khoản: `Thể hình` | `Chạy km` | `Gym`.
   - Bổ sung nút `+1 Buổi Gym` ngay trên thẻ Gym để ghi nhận buổi tập.
3. **Thay hướng dẫn Gym bằng Sân khấu 3D Biomechanical Animator + Bản đồ cơ giải phẫu Mặt Trước/Sau (`app/gym-visual.js`)**:
   - Học hỏi kiến trúc trực quan từ các dự án open-source trên GitHub (`d4nieldev/MuscleMap`, `founden-bot/muscle-map`, `HichamELBSI/react-native-body-highlighter`, `DuarteSantos8/openGym`, `wger-project/wger`, `yuhonas/free-exercise-db`).
   - 100% offline, 0 `node_modules`, 0 phụ thuộc CDN.
   - Canvas 2D 3D-shaded athletic mannequin có nền sàn phối cảnh 3D, depth-sorting (Painter's algorithm), thiết bị 3D (thanh đòn, bánh tạ, tạ đơn, Plyo Box, thảm), xoay 3 góc camera (`3/4`, `Ngang`, `Trước`), tốc độ (`0.75x`, `1x`, `1.25x`), tạm dừng/phát, nhãn pha hít thở.
   - Bản đồ cơ SVG Mặt Trước & Mặt Sau tô sáng cơ chính (`#ff2a3c`) và cơ phụ (`#c6ff00`).
4. **Quy tắc bắt buộc**:
   - Lưu 100% trên ổ `D:`, 0 `node_modules`.
   - Nâng `CACHE_NAME` trong `app/sw.js` lên `moe-run-offline-v20` và precache `./gym-visual.js`.
   - Chạy `node --check` & `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`, đóng gói `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/`, kiểm tra thực tế trên trình duyệt `390×844`, cập nhật `HANDOFF.md` & `REPORT.md`, commit git và gửi Zalo.
