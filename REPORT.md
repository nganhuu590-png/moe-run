# BÁO CÁO — Moe Run `v29` (Bảo Mật Cao · Cổng Phê Duyệt Google · Web Admin `/admin.html`)

## 1. Link truy cập chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (Firebase Hosting, `v29`, cache `moe-run-offline-v29`)
- **Trang Web Admin (chỉ Admin `nganmoe2k3@gmail.com`):** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk` mới nhất:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Hệ thống bảo mật & phân quyền đã triển khai
- **Cổng khóa phê duyệt Google (`#auth-gate-overlay`):** Chặn cứng toàn bộ giao diện (`.app-shell` `inert`) khi chưa đăng nhập hoặc chưa được phê duyệt. Đã gỡ đường tắt `Dùng tạm Offline` và ẩn `#acc-local-form`.
- **Chính sách Offline + Thu hồi tức thì:** Người đã được duyệt chạy bộ tắt mạng bình thường (`moe_run_access_v1`); ngay khi có mạng trở lại app tự đối chiếu Firestore (và poll 15s khi `pending`) — tài khoản bị kích sẽ bị xóa cache, dừng GPS tracker và khóa ngay lập tức.
- **Web Admin (`app/admin.html` & `app/admin.js`):**
  - 3 chỉ số nhanh: `Chờ duyệt` · `Đã duyệt` · `Đã kích / Khóa`.
  - Duyệt trước theo email Gmail (`/invites/{emailKey}`).
  - Phê duyệt, Kích khỏi App (tự xóa khỏi `/leaderboard` & thu hồi `/invites`), Duyệt lại, hoặc Xóa vĩnh viễn hồ sơ.
- **Bảo mật phía máy chủ (`firestore.rules`):**
  - `isAdmin()`: `email_verified == true` và `email.lower() == 'nganmoe2k3@gmail.com'`.
  - `isApprovedMember()`: bắt buộc `isAdmin()` hoặc `/access/{uid}.status == 'approved'`.
  - Người dùng thường không thể tự duyệt, không thể tự gỡ kích, không thể đọc danh sách `/access` hay `/leaderboard` nếu chưa được duyệt.
  - Tự tạo `/access/{uid}` chỉ cho phép `pending`/`self`, hoặc `approved`/`invite` khi email đã xác minh tồn tại trong `/invites/{emailLower}`.
- **Native Android APK (`v29`):** Nâng `versionCode = 29`, `versionName = "29.0"`, đồng bộ quy trình build `MoeRun-v29-android.apk`.

## 3. Kiểm chứng kỹ thuật
- `node --check`: sạch 100% toàn bộ `app/*.js` (kể cả `admin.js`).
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`33/33 pass`**.
- **`0 node_modules`**, 0 URL ngoài mới trong `app/`.
