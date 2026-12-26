# BÁO CÁO — Moe Run `v21` (10 Bậc Thể Hình Siêu Cấp · Giải Thích Viết Tắt Tiếng Việt · Đăng Thẳng Lên Web Live)

## 1. Tính năng mới đã hoàn thiện
- **10 Bậc Thể Hình Siêu Cấp (`PHYSIQUE_TIERS`, `computePhysiqueTier` trong `science.js`):**
  - `🥉 1. Nhập Môn` (0đ) → `💪 2. Sơ Cấp` (150đ) → `🔥 3. Trung Cấp` (400đ) → `⚡ 4. Khá Cứng` (800đ) → `🛡️ 5. Cao Cấp` (1.500đ) → `🦅 6. Tinh Anh` (2.800đ) → `🦁 7. Mãnh Thú` (5.000đ) → `🔱 8. Chiến Thần` (9.000đ) → `👑 9. Siêu Cấp` (16.000đ) → `🐉 10. Siêu Cấp Thần Thoại` (30.000đ).
  - Thẻ Rank hiển thị **1 thanh tiến độ Điểm Thể Hình** kèm dòng công thức rõ ràng: `1km = +10đ · 1h chạy = +50đ · 1 buổi Gym = +120đ · 1 bài Gym = +35đ · BMI chuẩn = +100đ` và bảng 10 bậc đầy đủ.
  - Dialog Tài khoản hiển thị **`BẢNG XẾP HẠNG THỂ HÌNH SIÊU CẤP`** với 3 nút lọc (`Thể hình | Chạy km | Gym`).
- **Việt hóa & giải thích toàn bộ ký hiệu viết tắt (`ABBREVIATION_GLOSSARY`, 18 mục):**
  - Bổ sung mục **`Giải thích toàn bộ ký hiệu viết tắt (PACE, BMI, VDOT, ACWR...)`** ngay trong Tab `Giáo án` (`PACE`, `BMI`, `MET`, `VDOT`, `HIIT`, `SPM`, `CTL`, `ATL`, `TSB`, `ACWR`, `Eddington (E)`, `PR`, `TSS`, `RPE`, `GAP`, `Tempo / Nhịp`, `1RM`, `GPX / TCX / CSV`).
  - Việt hóa trực tiếp nhãn trên toàn app: `PACE (PHÚT/KM)`, `TỔNG CALO`, `TỐC ĐỘ TB`, `CALO THỰC`, `Dẫn tốc: Tắt`, lưới độ khó 3×2 (`1·Dễ`, `2·Cơ bản`, `3·Trung bình`, `4·Khá`, `5·Khó`, `6·Đỉnh cao`), `Nhịp 2-1-1 (hạ-giữ-lên)`, `CTL · Thể lực`, `ATL · Độ mệt`, `TSB · Sẵn sàng`, `ACWR · Quá tải`, `Độ đều (Eddington)`, `Tải tập`, `Độ mệt buổi chạy (RPE 1–10)`, `Quy đổi bằng (GAP)`.
- **Cập nhật `AGENTS.md`:** quy định mọi lần nâng cấp sau tự động đóng gói POSIX zip và đăng thẳng lên Web Live + gửi link về Zalo.
- **Nâng Cache & Đăng Web Live:**
  - `sw.js` → **`moe-run-offline-v21`**.
  - `D:\appchaybo\moe-run-app.zip` (**`578.8 KB`**, 18 entries chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
  - **Live URL (Netlify Drop):** `https://joyful-medovik-6711a0.netlify.app/` (mật khẩu tạm `My-Drop-Site` khi chưa claim; link claim: `https://app.netlify.com/drop/joyful-medovik-6711a0/claim`).

## 2. Kiểm chứng thực tế trên ổ `D:`
- `node --check`: sạch 100% · `node --test`: **25/25 pass** · **`0 node_modules`**.
- Trình duyệt `390×844` (`http://127.0.0.1:8080/`):
  - **Tab `Chạy`:** nhãn tiếng Việt sắc nét, không tràn/cắt chữ.
  - **Tab `Giáo án`:** lưới 6 độ khó 3×2 rõ chữ, 3D Gym hiển thị `Nhịp 2-1-1 (hạ-giữ-lên)`, bảng 18 giải thích viết tắt đầy đủ.
  - **Tab `Lịch sử` & `#dlg-account`:** thẻ `Sơ Cấp · Bậc 2/10`, bảng 10 Bậc Thể Hình Siêu Cấp, hộp thoại xếp hạng 3 nút lọc — **0 lỗi console / 0 uncaught errors / 0 lỗi network** (`12/12 HTTP 200 OK`).
- **Netlify Drop:** tải lên thành công không cần đăng nhập/CAPTCHA, xác nhận trang mở đúng cổng mật khẩu tạm của Netlify (`My-Drop-Site`).
