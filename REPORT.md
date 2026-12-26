# BÁO CÁO — Moe Run `v18` (Giáo án 6 Độ Khó · Rank 12 Con Giáp đỉnh 🐉 Rồng · Tài khoản Google & Đồng bộ Cloud)

## 1. Tính năng mới đã hoàn thiện
- **Giáo án chia 6 độ khó (`science.js`, Tab `Giáo án`):** dải 6 nút `1·Dễ`, `2·CB`, `3·TB`, `4·Khá`, `5·Khó`, `6·Elite`, nút **`Tự chọn`** gợi ý cấp từ tốc độ chạy thực tế, và hộp yêu cầu đầu vào cụ thể (số sao, điều kiện 5K/10K/HM/FM, khối lượng km/tuần).
- **Rank 12 Con Giáp độ khó cao (`science.js`, Tab `Lịch sử` & góc avatar Topbar):**
  - 12 bậc từ yếu → mạnh: `1. 🐭 Tý · Chuột (0km/0h)` · `2. 🐔 Dậu (20km/2h)` · `3. 🐇 Mão (60km/6h)` · `4. 🐷 Hợi (130km/13h)` · `5. 🐐 Mùi (240km/24h)` · `6. 🐶 Tuất (400km/38h)` · `7. 🐒 Thân (650km/60h)` · `8. 🐍 Tỵ (1.000km/90h)` · `9. 🐎 Ngọ (1.500km/130h)` · `10. 🐂 Sửu (2.200km/185h)` · `11. 🐯 Dần (3.200km/260h)` · **`12. 🐉 Thìn · RỒNG (5.000 km & 400 giờ)`**.
  - Bắt buộc thỏa **đồng thời** cả `km` lẫn `giờ`, tự lọc bản ghi lỗi `>40 km/h`, hiển thị 2 thanh `<progress>` và bảng tra đủ 12 bậc.
- **Tài khoản Google & Đồng bộ Cloud Offline-First (`auth-sync.js`, `#dlg-account`):**
  - Hỗ trợ **Đăng nhập Google thật** qua Firebase Auth popup (khi gắn `apiKey/authDomain/projectId` trong mục Cấu hình Firebase) và **Tạo hồ sơ nhanh offline** dùng ngay không cần mạng.
  - Tự động giữ hàng đợi `moe_run_sync_state_v1` khi offline và đồng bộ lên Firestore REST API (`users/{uid}` + `leaderboard/{uid}`) ngay khi có mạng (`online` event); có Bảng xếp hạng thật (không bịa tài khoản giả).
- **Nâng Cache:** `sw.js` lên **`moe-run-offline-v18`** (precache thêm `./auth-sync.js`).

## 2. Dung lượng & Kiểm chứng trên ổ `D:`
- Gói `app/` (2 bản đồ offline = `24.981` đường & hẻm + đầy đủ tính năng `v18`): **`789.2 KB`**, **`0 node_modules`**.
- `node --check`: sạch 100% (`SYNTAX_OK`) · `node --test`: **22/22 pass**.
- Trình duyệt `390×844` (`http://127.0.0.1:8080`): Topbar 0 tràn (`380px <= 390px`), `#brand-rank-dot` gọn đẹp trên góc avatar; Tab `Giáo án` 6 nút độ khó đổi mượt sang `CẤP 5 · KHÓ`; Tab `Lịch sử` đủ 12 con giáp từ `Tý · Chuột` đến `Thìn · RỒNG` (`5.000 km / 400h`); hộp thoại `#dlg-account` mở sạch; **0 lỗi console / 0 lỗi network** (`11/11` HTTP `200 OK`).
- **Đóng gói GitHub Pages:** đã khởi tạo Git repo (`main`, commit `a9d59fc`, 27 file), thêm `.github/workflows/deploy-pages.yml`, `.gitignore`, cập nhật `manifest.webmanifest`, và script `scripts/deploy-github.mjs` để các lần nâng cấp sau chỉ cần 1 lệnh tự test → push → deploy HTTPS.
