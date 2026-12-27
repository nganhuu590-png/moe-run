# Moe Run v42 — Kho Máy Gym 48 Bài & Giáo Án Kết Hợp (Siêu Nhẹ, Mở Nhanh)

## Yêu cầu người dùng
> giáo án ,và gym thêm vào lên google tìm hiểu gm thêm đủ bài vào do nhiều loại máy mà nâng cấp ưu tiên phải nhẹ dễ mở

## Mục tiêu kỹ thuật v42
1. **Kho Máy Gym 48 bài đầy đủ thiết bị (`app/gym-catalog.js`, tải lười `import()`):**
   - Bao phủ **6 nhóm thiết bị**: `Máy khối`, `Máy cáp`, `Máy Smith`, `Tạ đòn`, `Tạ đơn`, `Xà/Thân`.
   - Đủ 6 nhóm cơ: Ngực (8), Lưng & Xô (8), Vai (6), Tay trước/sau (7), Chân/Mông/Bắp chân (13), Bụng & Lưng dưới (6).
   - Mỗi bài đều ghi rõ **hướng dẫn chỉnh máy (`machineSetup`)**, **máy thay thế khi đông (`altMachine`)**, nhịp độ, số hiệp/lần, gợi ý tạ theo cân nặng & tái sử dụng trọn 50 ảnh người thật hiện có (**0 KB ảnh thêm**).
   - Bộ lọc nhanh theo **nhóm cơ + loại máy + ô tìm kiếm tiếng Việt không dấu/có dấu tức thì**.
2. **Giáo án nâng cấp 3 nhánh (`#plan-track-bar`):**
   - **`🏃 Chạy (6 cấp)`**: kèm **chu kỳ tăng tải 4 tuần** (Xây nền 85% → Tăng tải 95% → Đỉnh tải 105% → Giảm tải Deload -25%).
   - **`🏋️ Chạy + Gym`**: lịch tập kết hợp (Concurrent Training) tách buổi Chân nặng khỏi ngày chạy nhanh/dài ≥24–48h, có nút **`Mở Gym →`** nhảy thẳng sang bài tập.
   - **`⚙️ Gym theo máy`**: 3 lịch thân thiện phòng máy (**Toàn thân 3 buổi**, **Trên/Dưới 4 buổi**, **Đẩy/Kéo/Chân 5 buổi**) kèm nút **`Mở máy →`**.
3. **4 công trình khoa học Google Scholar mới (`34` tổng cộng):** Haugen et al. (2023), Maeo et al. (2021), Maeo et al. (2023), Llanos-Lagos et al. (2024).
4. **Siêu nhẹ & mở nhanh:** Module `gym-catalog.js` (~25 KB) chỉ tải khi mở tab Gym hoặc Giáo án (`import()` động, tab Chạy tốn 0 ms phân tích); ảnh Gym `loading="lazy" decoding="async"`; danh sách dài áp dụng `content-visibility: auto`.
5. **Đồng bộ `v42`:** `sw.js`, `index.html`, `admin.html`, Android `versionCode = 42` / `versionName = "42.0"`, workflow `46 checks`, kiểm thử `46/46`, `moe-run-app.zip`, Firebase Hosting (`https://nganmoerun.web.app`), `HANDOFF.md` & `REPORT.md`, commit/push `main`, xác minh live & báo Zalo.
