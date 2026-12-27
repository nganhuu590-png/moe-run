# Moe Run v31 — Kiểm Tra Toàn Diện GPS Offline & Dọn Xung Đột

## Kết quả rà soát & 6 lỗi/rủi ro đã sửa
1. **Mất 10–30m đầu khi bấm BẮT ĐẦU (`tracker.js`):** Trước đây `start()` gọi `resetData()` xóa mất vị trí GPS đã bắt sẵn (`lastPosition`). Nay `start()` giữ lại khóa GPS ấm (≤15 giây, sai số ≤50m) để ghi ngay từ **mét 0**.
2. **Thiếu trường khi khôi phục buổi chạy dở (`tracker.js`):** `serializeState()` / `restoreState()` nay giữ đầy đủ độ cao (`ele`), `treadmillMode`, `stepCount`, và `lastSlopeGradePct`.
3. **Mạng chập chờn (lie-fi) giữa buổi chạy (`auth-sync.js` & `app.js`):**
   - `verifyOrRequestAccess()` không bao giờ khóa nhầm người đã duyệt khi gặp lỗi tạm thời (`401`/`403` proxy/`408`/`429`/`5xx`); chỉ khóa khi nhận phản hồi thu hồi rõ ràng (`kicked`/`pending` hoặc `404` bị xóa).
   - `maybeRecheckAccessOnline()` tạm hoãn kiểm tra quyền khi đang chạy (`tracker.state === 'running'`), và `applyAuthGateUi()` không hủy buổi chạy đang dở bởi lỗi mạng tạm thời.
4. **Hộp thoại `#dlg-sos`:** Bổ sung vào danh sách polyfill bấm ngoài đóng hộp thoại.
5. **Thông báo WebView Android cho Google Sign-In:** Giải thích rõ khi chạy trong WebView APK bị Google chặn popup.
6. **Xóa workflow cũ lỗi:** Xóa `.github/workflows/deploy-pages.yml` (Firebase Hosting là host web duy nhất).

## Kiểm chứng (`v31` / `moe-run-offline-v31`)
- `node --check` sạch, `node --test D:\appchaybo\duanaaa\tests\tracker.test.mjs` đạt **`35/35 pass`**.
- `0 node_modules`, deploy Firebase Hosting `v31`, build APK **`MoeRun-v31-android.apk`** trên GitHub Actions, kiểm chứng trình duyệt & báo cáo Zalo.
