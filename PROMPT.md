# Yêu cầu Moe Run `v23` — Đăng Nhập Google Thật · Cập Nhật Cân Nặng/Chiều Cao 1–3 Tháng · Giải Thích Mục Tiêu Chạy Tức Thì · Gym 3D Chuẩn Hevy/MuscleWiki & Khoa Học ACSM/NSCA/Google Scholar

## Mục tiêu
1. **Đăng nhập Google thật ngay khi mở app (`#dlg-onboarding` Bước 1):** tạo Firebase Web App trên `nganmoerun`, nhúng sẵn `DEFAULT_FIREBASE_CONFIG` vào `auth-sync.js`, bật Google Sign-In qua Firebase Auth.
2. **Cập nhật định kỳ Cân nặng & Chiều cao sau 1 tháng / 3 tháng (`bodyLog` + `recheckMonths`):** nhắc tự động khi quá chu kỳ, lưu lịch sử thay đổi, và tự tính lại tốc độ chạy, calo, lượng đạm (`1.6 g/kg/ngày`), giáo án Gym & mức tạ gợi ý.
3. **Giao diện Chạy rõ ràng + hộp giải thích tức thì (`#goal-explain-box`):** đổi tên nút mục tiêu (`3 km`, `5 km`, `10 km`, `21 km`, `30 phút`, `Biến tốc 5×1p (HIIT)`, `400m×6 vòng`, `Chạy 3p/Đi 1p`), chọn là hiện ngay giải thích tiếng Việt ngắn gọn bên dưới.
4. **Tab `🏋️ Gym 3D` dễ thấy & chuẩn app Gym chuyên nghiệp (Hevy / Strong / MuscleWiki / openGym):** icon nổi bật cho 5 tab, lọc nhóm cơ, bảng ghi hiệp & mức tạ gợi ý theo cân nặng (tự chạy đồng hồ nghỉ hiệp khi tick `✓`, tính tổng Volume kg), cộng khung **Khoa Học Thể Hình (Google Scholar · ACSM · NSCA)**.
5. **Nguồn khoa học thể hình thật có mã DOI:** **22 công trình Google Scholar** (+ ACSM 2009, Morton 2018, Grgic 2018) & **18 repo GitHub** (+ `alexpcosta/opengym`, `skulptapp/skulpt`, `InlitX/GymMane`).
6. **Vá triệt để `Cache-Control: no-cache` cho `/` và `/index.html`**, nâng `sw.js` lên `moe-run-offline-v23`, đăng thẳng lên **`https://nganmoerun.web.app`**.
