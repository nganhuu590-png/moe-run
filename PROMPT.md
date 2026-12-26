# Yêu cầu Moe Run `v26` — Sửa Đăng Nhập Google · Kiểm Tra Xung Đột · Tinh Gọn Giao Diện & Tính Năng

## 1. Mục tiêu
Sửa triệt để lỗi đăng nhập Google trên `https://nganmoerun.web.app` (mượt cả máy tính lẫn điện thoại), kiểm tra sạch xung đột code/cache/giao diện, và tinh gọn mạnh 5 tab — giữ đúng thông tin & tính năng cần thiết, bỏ/thu gọn toàn bộ phần thừa gây rối mắt.

## 2. Ràng buộc bất biến
- 100% lưu trên ổ `D:` (`D:\appchaybo\duanaaa\` & `D:\appchaybo\vietprompt\`), `0 node_modules`.
- Giữ 100% offline-first (tắt mạng, bật GPS vẫn chạy & xem bản đồ TP. Nha Trang + TP. Buôn Ma Thuột).
- Xóa sạch phần thừa/cache cũ, nâng `CACHE_NAME` lên `moe-run-offline-v26`.
- Mọi ký hiệu viết tắt trên giao diện phải Việt hóa hoặc giải thích ngắn gọn dễ hiểu.
- Chỉ dùng nguồn khoa học Google Scholar có mã DOI thật & repo GitHub uy tín, không tự bịa.

## 3. Ưu tiên tránh xung đột
`(1) Đăng nhập Google thật + lưu/đồng bộ an toàn` → `(2) Giao diện gọn, thoáng, ưu tiên trực quan/hình ảnh` → `(3) Tính năng cốt lõi chính xác, cắt bỏ phần thừa`.

## 4. Chức năng cốt lõi (Sửa · Giữ · Bỏ/Thu gọn)
- **Sửa đăng nhập Google (`app/auth-sync.js` + Firebase `nganmoerun`):**
  - Rà soát Authorized Domains & cấu hình Firebase Auth (`nganmoerun.web.app`, `nganmoerun.firebaseapp.com`).
  - Dùng `signInWithPopup` trên máy tính và tự dự phòng `signInWithRedirect` + `getRedirectResult` khi điện thoại chặn popup.
  - Phát hiện trình duyệt nhúng (Zalo / Facebook / TikTok — nơi Google chặn OAuth WebView) để nhắc rõ 1 bước mở bằng Safari/Chrome.
  - Báo lỗi tiếng Việt rõ nguyên nhân theo mã lỗi Firebase thay vì báo chung chung.
- **Kiểm tra & diệt xung đột toàn web:**
  - Soát trùng ID DOM, cache Service Worker cũ, listener trùng, tràn/cắt khung trên cả máy tính (`1280×800`) và điện thoại (`390×844`), đảm bảo `0` lỗi console/network.
- **Tinh gọn giao diện từng tab (Giữ cần thiết · Bỏ/thu gọn thừa):**
  - **Tab `🏃 Chạy`:** Giữ bản đồ offline Nha Trang/BMT, tìm đường/hẻm, nút `BẮT ĐẦU` (đếm ngược 3-2-1), 6 chỉ số chính, chọn mục tiêu gọn. **Bỏ:** chế độ Ghost đua bóng ma, nút nhiệt toàn bộ tuyến, ẩn hộp giải thích dài mặc định (chỉ hiện gọn 1 dòng khi chọn mục tiêu).
  - **Tab `🏋️ Gym`:** Giữ lịch PPL + Bụng (`Ngực·Tay sau·Bụng`, `Lưng·Tay trước·Bụng`, `Chân·Mông`, `Bổ trợ chạy`), **50 ảnh người thật** + bản đồ cơ, ghi hiệp + `1RM` + đồng hồ nghỉ. **Bỏ/Thu gọn:** bỏ mô hình 3D thô (chỉ dùng ảnh người thật sắc nét), gom hộp giải thích khoa học & khởi động 5p vào mục đóng gọn mặc định.
  - **Tab `📋 Giáo án`:** Giữ khai báo chiều cao/cân nặng (nhắc cân lại 1–3 tháng), Calo + TDEE/Macro gọn, giáo án 6 độ khó rõ ràng. **Thu gọn:** gộp Nhiệt độ·Nước·Gel, 5 vùng VDOT, 3 Luật vàng, giải thích viết tắt và 27 nguồn DOI vào mục `<details>` đóng mặc định.
  - **Tab `📊 Phân tích`:** Giữ Thể lực/Mệt mỏi (`CTL/ATL/TSB/ACWR`), Khối lượng cơ Gym/tuần (`≥10 hiệp/tuần`), 5 vùng nhịp tim (`Tanaka 2001`), Km/tuần & Dự đoán cự ly. **Bỏ:** lưới nhiệt 16 tuần + Eddington, bảng/biểu đồ so sánh A vs B dài dòng.
  - **Tab `🏆 Xếp hạng`:** Giữ thẻ Huy hiệu SVG động + hào quang, Bảng 10 Bậc Thể Hình (chạm xem thử, thu gọn mặc định), Bảng xếp hạng Thể hình, Kỷ lục (PR) & Lịch sử chạy. **Bỏ:** nút xuất `TCX` thừa (chỉ giữ `GPX`, `CSV`, `Sao lưu/Nhập`).

## 5. Tiêu chí nghiệm thu
- `node --check` sạch 100%, `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` pass 100%, `0 node_modules`.
- Đóng gói `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/` (`BACKSLASH_COUNT=0`), deploy lên `https://nganmoerun.web.app`.
- Kiểm chứng trực tiếp trên trình duyệt (`1280×800` & `390×844`): giao diện thoáng gọn, `0` lỗi console/network, bấm thử `Đăng nhập Google` đúng luồng không lỗi cấu hình.
- Cập nhật `HANDOFF.md`, `REPORT.md`, commit git và gửi tóm tắt + link về Zalo.
