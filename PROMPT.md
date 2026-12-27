# Moe Run v30 — Sửa lỗi "phê duyệt rồi mà không vào được"

## Nguyên nhân gốc đã xử lý
1. Bạn bè đã đăng nhập lần đầu (đã có `/access/{uid}` = `pending`) rồi Admin mới thêm Gmail vào **Duyệt trước** (`/invites/{email}`): trước đây client không kiểm tra lại `/invites/{email}` khi `/access` đã tồn tại, và `/admin.html` cũng không tự nâng cấp hồ sơ trùng Gmail.
2. Token Google hết hạn / chưa khôi phục kịp (`not_ready` / `401`) khi bấm `↻ Kiểm tra phê duyệt` hoặc tải lại trang → bị rơi vào nhánh `signed_out`.
3. Thiếu `cache: 'no-store'` trên các request `GET` Firestore.
4. Thêm lại Gmail đã có trong `/invites` bị lỗi 403 do `createdAt` bị khóa bất biến.
5. Cần lọc `photoURL` chỉ nhận `http(s)://` và gọi `map.resize()` sau khi mở khóa `#auth-gate-overlay`.

## Thay đổi chính (`v30` / `moe-run-offline-v30`)
- `firestore.rules`: cho phép tự nâng `pending` → `approved` qua `/invites/{email}` (chặn tuyệt đối từ `kicked`), và cho phép Admin cập nhật lại `/invites/{emailKey}` (chỉ khóa `email` bất biến).
- `app/auth-sync.js`: thêm `ensureFreshIdToken()`, `cache: 'no-store'`, retry khi `401`, tự nâng `pending` → `approved` khi có `/invites`, lọc `photoURL`.
- `app/admin.js`: thêm Gmail vào duyệt trước sẽ tự động duyệt luôn tài khoản trùng Gmail đang `pending`/`kicked`.
- `app/app.js`: xử lý rõ trạng thái `not_ready`, poll 6s khi `pending`, gọi `ensureFreshIdToken(..., { forceRefresh: true })` khi bấm `↻ Kiểm tra phê duyệt`, gọi `map.resize()` sau khi mở khóa.
- Bump `v30` trên Web, SW, Android APK (`versionCode = 30`) và GitHub Actions (`34` tests).
