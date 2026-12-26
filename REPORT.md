# BÁO CÁO — Moe Run `v20` (Bảng Xếp Hạng Thể Hình · Bỏ Giày Chạy Bộ · Sân Khấu 3D Gym & Bản Đồ Cơ Mặt Trước/Sau)

## 1. Tính năng mới & dọn dẹp đã hoàn thiện
- **Xóa sạch tính năng Giày chạy bộ (`GIÀY CHẠY BỘ`):**
  - Gỡ bỏ hoàn toàn khối `.gear-card` ở Tab `Lịch sử`, `#inp-stop-shoe` ở hộp thoại kết thúc chạy, các quy tắc CSS `.gear-*`, và các hàm `loadShoes`/`saveShoes`/`addShoe`/`setActiveShoe`/`deleteShoe`/`computeShoeUsage` trong `storage.js`.
  - Bỏ cột `Giay` trong xuất CSV, bỏ `shoes`/`shoeName` trong sao lưu JSON và Cloud Sync; đưa `moe_run_shoes_v1` vào `LEGACY_KEYS` để tự xóa trên thiết bị cũ.
- **Nâng cấp Bảng Xếp Hạng Thể Hình (`computePhysiqueProfile`, `science.js`, `app.js`, `auth-sync.js`):**
  - Chuyển đổi từ xếp hạng chạy bộ đơn thuần sang **Điểm Thể Hình** kết hợp: `cardioScore` (km×10 + giờ×50) + `gymScore` (bài tick×35 + buổi Gym×120) + `bmiBonus` (BMI châu Á 18.5–22.9: +100, 17.5–24.9: +50), giữ nguyên Rank 12 Con Giáp (🐭 Chuột → 🐉 RỒNG).
  - Thêm nút **`+1 Buổi Gym`** trong thẻ Gym để cộng trực tiếp số buổi Gym (`sessionsCount` lưu `moe_run_gym_v1`).
  - Thẻ Rank hiển thị 3 ô chỉ số (`Thể hình`, `Gym`, `BMI`) và hộp thoại Tài khoản có 3 nút lọc xếp hạng: **`Thể hình` | `Chạy km` | `Gym`**.
- **Sân khấu 3D Gym & Bản đồ cơ giải phẫu Mặt Trước/Sau (`app/gym-visual.js`, 0 phụ thuộc, 100% offline):**
  - Tham khảo kiến trúc các repo open-source GitHub: `d4nieldev/MuscleMap`, `founden-bot/muscle-map`, `HichamELBSI/react-native-body-highlighter`, `DuarteSantos8/openGym` (cùng `wger-project/wger`, `yuhonas/free-exercise-db`) — tổng cộng **15 repo GitHub** & **19 công trình Google Scholar**.
  - **15+ hoạt họa 3D-shaded athletic mannequin** (gắn đầy đủ cho 17 bài tập trong 3 giáo án), depth-sorting theo trục Z, thiết bị 3D (thanh đòn, bánh tạ, tạ đơn, Plyo Box, thảm, xà đơn), 3 góc quay (`3/4`, `Ngang`, `Trước`), 3 tốc độ (`0.75x / 1x / 1.25x`), tạm dừng/phát.
  - Đã tinh chỉnh thẩm mỹ trực tiếp từ ảnh chụp trình duyệt: sửa hướng cung bo tròn khớp capsule mượt, dùng pháp tuyến vuông góc cột sống tránh xoắn thân khi Deadlift/RDL, bỏ chấm xanh robot ở khớp, và chuyển nhãn góc/tốc độ xuống góc dưới phải để không bao giờ đè chữ pha hít thở.
  - **Bản đồ cơ SVG Mặt Trước & Mặt Sau (`TRƯỚC / SAU`)** tô sáng cơ chính (`#ff2a3c` + phát sáng) và cơ phụ (`#c6ff00`).
- **Nâng Cache & Đóng gói:** `sw.js` → **`moe-run-offline-v20`** (đã precache `./gym-visual.js`); đóng gói lại `D:\appchaybo\moe-run-app.zip` (**`576.7 KB`**, 18 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).

## 2. Kiểm chứng thực tế trên ổ `D:`
- `node --check`: sạch 100% tất cả file `.js` trong `app/` · `node --test`: **24/24 pass** · **`0 node_modules`**.
- Trình duyệt `390×844` (`http://127.0.0.1:8080`):
  - **Tab `Giáo án`**: `Bodyweight / Goblet Squat` (`3/4`), `Glute Bridge / Hip Thrust` (`Ngang`) hiển thị mô hình 3D mượt, bản đồ cơ `TRƯỚC / SAU` đổi màu chính xác theo bài, không đè chữ; nút `+1 Buổi Gym` cập nhật live `Đã log 1 buổi Gym`.
  - **Tab `Lịch sử` & `#dlg-account`**: xác nhận không còn thẻ `GIÀY CHẠY BỘ`; thẻ Rank hiển thị `Thể hình 170 (Săn chắc) · Gym 1 buổi · BMI 23.5 (+50 điểm)`; hộp thoại xếp hạng hiển thị `BẢNG XẾP HẠNG THỂ HÌNH` với 3 nút lọc (`Thể hình | Chạy km | Gym`).
  - **0 lỗi console / 0 uncaught errors / 0 lỗi network** (`12/12 HTTP 200 OK`).
