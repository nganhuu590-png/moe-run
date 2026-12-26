# PROMPT: Moe Run v18 — Giáo án 6 Độ Khó + Rank 12 Con Giáp (Đỉnh 🐉 Rồng) + Tài khoản Google & Đồng bộ Cloud Offline-First

## 1. Mục tiêu
Nâng cấp **Moe Run** thêm 3 hệ thống gắn kết chặt chẽ: (1) **Giáo án chia rõ 6 mức độ khó** (`Dễ → Siêu khó`) kèm yêu cầu đầu vào & nút tự gợi ý cấp theo lịch sử chạy; (2) **Hệ thống Rank 12 Con Giáp độ khó cao** (từ yếu nhất `🐭 Tý · Chuột` đến mạnh nhất `🐉 Thìn · RỒNG` = `5.000 km & 400 giờ`) tính đồng thời cả **quãng đường (km)** lẫn **thời gian (giờ)**; (3) **Tài khoản Google & Đồng bộ Cloud Offline-First** (`auth-sync.js`) sẵn sàng gắn Firebase Auth + Firestore REST API và dùng tài khoản cục bộ ngay khi offline, tự động đồng bộ khi có mạng trở lại.

## 2. Ràng buộc bất biến
- **100% trên ổ `D:`**, 0 `node_modules`, chạy 100% khi tắt mạng (chỉ gọi Google/Firebase khi người dùng chủ động đăng nhập lúc có mạng).
- Giữ Topbar `390px` gọn 0 tràn (gắn emoji rank ngay góc avatar `.brand-rank-dot`).
- Nâng `sw.js` lên `moe-run-offline-v18` (precache thêm `./auth-sync.js`).

## 3. Ưu tiên tránh xung đột
- Giữ nguyên 100% chữ ký/độ dài `RUNNING_LEVELS` (`6`), `SCIENTIFIC_REFERENCES` (`15`), `GITHUB_OPEN_SOURCE_REFS` (`10`), 2 bản đồ offline Nha Trang & Buôn Ma Thuột, và toàn bộ 21 test cũ.
- Dùng `textContent` cho mọi tên/email người dùng nhập (chống XSS); không bịa tài khoản giả trên bảng xếp hạng.

## 4. Chức năng cốt lõi
- **Giáo án 6 độ khó (`science.js`, Tab Giáo án):** dải 6 nút `1·Dễ .. 6·Elite`, nút `Tự chọn`, hộp yêu cầu đầu vào (`difficulty`, `stars`, `requirement`, tốc độ, pace, km/tuần).
- **Rank 12 Con Giáp (`science.js`, Tab Lịch sử):** `ZODIAC_RANKS` (12 bậc, đỉnh `🐉 Thìn · RỒNG` `5000 km / 400h`), `computeZodiacRank()` lọc bản ghi lỗi `>40 km/h`, bắt buộc thỏa **đồng thời** cả `minKm` và `minHours`, 2 thanh `<progress>` và bảng tra 12 bậc.
- **Tài khoản Google & Cloud Sync Offline-First (`auth-sync.js`, `#dlg-account`):** đăng nhập Google qua Firebase Auth popup (khi gắn config) hoặc tài khoản nội bộ tức thì offline, hàng đợi `moe_run_sync_state_v1`, tự đồng bộ Firestore REST API khi `online` & tải Bảng xếp hạng thật.

## 5. Tiêu chí nghiệm thu
- `node --check` sạch 100%, `node --test` pass 100% (bao gồm test 6 độ khó, Rank 12 con giáp chặn đủ cả km & giờ, lọc gian lận `>40 km/h`, và sync queue offline → online).
- Trình duyệt `390×844`: Topbar 0 tràn, Tab `Giáo án` 6 nút độ khó hoạt động, Tab `Lịch sử` hiện thẻ Rank 12 Con Giáp + bảng 12 bậc + `#dlg-account`, `0` lỗi console/network.
- Cập nhật `HANDOFF.md` & `REPORT.md`, gửi tóm tắt về Zalo Bot.
