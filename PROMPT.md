# Yêu cầu Moe Run `v21` — Xếp Hạng Thể Hình Siêu Cấp, Giải Thích Toàn Bộ Viết Tắt & Đăng Thẳng Lên Web

## Mục tiêu
1. **Đổi bảng xếp hạng sang 10 Bậc Thể Hình Siêu Cấp (`PHYSIQUE_TIERS`)**: từ `🥉 Nhập Môn` → `💪 Sơ Cấp` → `🔥 Trung Cấp` → `⚡ Khá Cứng` → `🛡️ Cao Cấp` → `🦅 Tinh Anh` → `🦁 Mãnh Thú` → `🔱 Chiến Thần` → `👑 Siêu Cấp` → `🐉 Siêu Cấp Thần Thoại`, tính theo Điểm Thể Hình (Chạy bộ + Gym + BMI) kèm dòng giải thích công thức rõ ràng ngay trên thẻ Rank.
2. **Việt hóa & giải thích ngắn gọn mọi ký hiệu viết tắt**: giải thích dễ hiểu `PACE`, `BMI`, `MET`, `VDOT`, `HIIT`, `SPM`, `CTL`, `ATL`, `TSB`, `ACWR`, `Eddington (E)`, `PR`, `TSS`, `RPE`, `GAP`, `Tempo`, `1RM`, `GPX / TCX / CSV`, và các nhãn tiếng Anh trong giao án / Gym / bảng phân tích.
3. **Tự động đăng thẳng bản `v21` lên Web Live (Netlify Drop)** sau khi kiểm thử; cập nhật `AGENTS.md` để từ nay mọi bản nâng cấp đều đẩy thẳng lên web luôn.

## Ràng buộc bất biến
- 100% ổ `D:`, `0 node_modules`, nâng `CACHE_NAME` lên `moe-run-offline-v21`, 100% offline.
- Tương thích ngược toàn bộ bài test cũ (`ZODIAC_RANKS`, `compareRunSegments`, `predictRaceTimes`, `v13` offline integrity).

## Tiêu chí nghiệm thu
- `node --check` sạch, `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` **100% pass**.
- `D:\appchaybo\moe-run-app.zip` chuẩn POSIX `/` (`BACKSLASH_COUNT=0`).
- Kiểm tra thực tế `390×844` trên `http://127.0.0.1:8080/` (`0` lỗi console/network) + đăng thẳng lên Netlify Drop lấy link HTTPS live.
- Cập nhật `HANDOFF.md`, `REPORT.md`, commit git & báo Zalo kèm link web.
