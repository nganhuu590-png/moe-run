# BÁO CÁO — Moe Run `v31` (Kiểm Toán Toàn Dự Án & Gia Cố GPS Offline)

## 1. Link chính thức
- **App Web/PWA:** **`https://nganmoerun.web.app`** (`v31`, cache `moe-run-offline-v31`)
- **Trang Web Admin:** **`https://nganmoerun.web.app/admin.html`**
- **Tải App Android `.apk`:** **`https://github.com/nganhuu590-png/moe-run/releases/latest`**

## 2. Xung đột / lỗ hổng thực tế đã phát hiện & sửa sạch
- **Mất 10–30m đầu tiên khi bấm `BẮT ĐẦU`:** Đã sửa `start()` giữ lại khóa GPS ấm (≤15s, sai số ≤50m) để ghi ngay từ mét 0.
- **Thiếu dữ liệu khi khôi phục buổi chạy dở:** Đã bổ sung `ele`, `treadmillMode`, `stepCount`, `lastSlopeGradePct` vào `serializeState()` / `restoreState()`.
- **Nguy cơ bị khóa/ngắt buổi chạy khi mạng chập chờn (lie-fi):** `verifyOrRequestAccess()` giữ quyền `approved` cached trước lỗi HTTP tạm thời (`401`/`403` proxy/`408`/`429`/`5xx`); `maybeRecheckAccessOnline()` tạm hoãn khi đang chạy; `applyAuthGateUi()` không dừng buổi chạy vì lỗi mạng tạm.
- **Fallback đóng hộp thoại `#dlg-sos`:** Đã thêm vào polyfill `closedBy`.
- **Workflow GitHub cũ luôn fail:** Đã xóa `.github/workflows/deploy-pages.yml`.
- **Hướng dẫn Google Sign-In trên WebView Android:** Bổ sung thông báo rõ nếu WebView bị Google chặn.

## 3. Kiểm chứng
- `node --check` sạch 100% · `node --test`: **`35/35 pass`** (gồm mô phỏng chạy 1.2 km thuần offline chỉ bật GPS).
- `NODE_MODULES=0`, `DUPLICATE_IDS=NONE` (`index.html` & `admin.html`), `0` broken imports.
- Gói nén: `D:\appchaybo\moe-run-app.zip` (72 file, chuẩn POSIX `/`, `BACKSLASH_COUNT=0`).
