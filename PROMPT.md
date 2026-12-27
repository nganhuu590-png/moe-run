# Moe Run v29 — Cổng Phê Duyệt Google Bảo Mật Cao & Web Admin (`/admin.html`)

## Yêu cầu người dùng
- Bảo mật cao: **không cho người lạ tự ý vào app**; mọi người (trừ Admin chính) sau khi đăng nhập Google đều phải **đợi Admin phê duyệt**.
- Có **Web Admin riêng** (`https://nganmoerun.web.app/admin.html`) để Admin:
  - Phê duyệt tài khoản đang chờ (`pending` → `approved`)
  - Mời/duyệt trước bằng email Gmail (`/invites/{emailKey}`) để bạn thân vào thẳng không phải chờ
  - **Kích (khóa/chặn)** bất kỳ tài khoản nào (`kicked`) — tự xóa khỏi bảng xếp hạng và thu hồi quyền ngay khi online
  - Xóa hẳn hồ sơ tài khoản không phải bạn bè
- **Tài khoản Admin duy nhất:** `nganmoe2k3@gmail.com` (`email_verified == true` trong Firestore Rules).
- **Chính sách Offline:** Người đã được duyệt vẫn chạy bộ offline bình thường (dùng quyền đã lưu trên máy); hễ có mạng app tự kiểm tra lại Firestore, nếu bị kích sẽ lập tức khóa màn hình `#auth-gate-overlay` và dừng tracker.
- **Chặn đường tắt cục bộ:** Ẩn hoàn toàn đăng nhập nội bộ (`#acc-local-form`) và bỏ nút `Dùng tạm Offline` trên onboarding.

## Quy tắc kỹ thuật & bảo mật
- 100% lưu trên ổ `D:`, `0 node_modules`, không URL ngoài mới trong `app/`.
- Bắt buộc cập nhật `firestore.rules` qua subagent `firestore-rules-author`.
- Nâng `CACHE_NAME` trong `app/sw.js` lên `moe-run-offline-v29`, thêm `./admin.html` & `./admin.js` vào `PRECACHE_ASSETS`.
- `firebase.json` thêm header `Cross-Origin-Opener-Policy: same-origin-allow-popups` cho `/admin` và `/admin.html`.
- Bump Android APK lên `versionCode = 29`, `versionName = "29.0"` (`MoeRun-v29-android.apk`).
- Test `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` đạt **`33/33 pass`**, deploy `firestore,hosting`, kiểm chứng trình duyệt, push GitHub Actions APK và báo cáo Zalo.
