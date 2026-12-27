# BÁO CÁO — Moe Run `v30` (Sửa Lỗi "Phê Duyệt Rồi Mà Không Vào Được")

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v30`, cache `moe-run-offline-v30`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`** (Admin: `nganmoe2k3@gmail.com`)
- **Tải App Android `.apk`:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Các nguyên nhân gốc đã xử lý triệt để
- **Whitelist Gmail không mở khóa người đã `pending`:** `verifyOrRequestAccess()` giờ tự đối chiếu `/invites/{email}` khi tài khoản đang `pending` (chặn tuyệt đối từ `kicked`) và nâng lên `approved`; đồng thời `/admin.html` khi bấm `+ Duyệt trước` tự duyệt ngay tài khoản trùng Gmail.
- **Token Google hết hạn / chưa khôi phục kịp (`not_ready` / `401`):** Thêm `ensureFreshIdToken()`, `auth.authStateReady()`, tăng timeout khôi phục phiên 3s → 8s, tự retry `401`, và nút `↻ Kiểm tra phê duyệt` ép làm mới token.
- **Cache HTTP trên Firestore `GET`:** Thêm `cache: 'no-store'` cho `/access`, `/invites`, `/users`.
- **Thêm lại Gmail trong `/invites` bị 403:** Cập nhật `firestore.rules` chỉ khóa `email` bất biến trên `/invites/{emailKey}`.
- **Phòng vệ giao diện:** Lọc `photoURL` chỉ giữ `http(s)://`, xử lý rõ `not_ready` trên `#auth-gate-overlay`, giảm chu kỳ kiểm tra khi chờ duyệt từ 15s xuống 6s, gọi `map.resize()` sau khi mở khóa.

## 3. Kiểm chứng
- `node --check` sạch 100% toàn bộ `app/*.js`.
- `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs`: **`34/34 pass`**.
- **`0 node_modules`**.
