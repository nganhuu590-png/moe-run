# BÁO CÁO — Moe Run `v41` (Gỡ Sạch 5 Xung Đột & Tối Ưu Nhẹ)

- **Web / PWA:** **`https://nganmoerun.web.app`** (`v41`, cache `moe-run-offline-v41`)
- **Android APK:** **`https://github.com/nganhuu590-png/moe-run/releases/download/android-latest/MoeRun-v41-android.apk`**
- **Đã giữ nguyên:** GPS 1Hz & bộ đệm đĩa offline, bản đồ Nha Trang & BMT `.json.gz`, A\* khớp đường cong, Kiểm chứng `v37`, Vẽ cung/dẫn đường `v38`, tối ưu 60–120fps `v39`, Segments & Replay `v40`, 50 ảnh Gym thật (nén gọn).
- **Đã sửa 5 xung đột & dọn rác:**
  - Thêm `speakVi()` (diệt lỗi `ReferenceError`), gộp 3 đoạn `speechSynthesis` trùng.
  - Sửa `clearOverlays({ keepPlanned })` giữ nguyên tuyến dẫn đường khi bấm Bắt đầu chạy.
  - Tự dọn overlay/tuyến/phân đoạn cũ khi đổi thành phố hoặc bật Máy chạy; dừng replay khi mở Kiểm chứng/So sánh/Segment.
  - Khóa `accLocalForm.hidden = true` đồng bộ cổng đăng nhập Google.
  - Xóa CSS chết `.gym-canvas*`, `.acc-local-form*`; thu gọn công cụ phụ vào nút `⚙️ Thêm`.
- **Dung lượng:** 50 ảnh Gym **`3.11 MB` → `1.21 MB` (-61.1%)** · tổng `app/` **`4.38 MB` → `2.48 MB` (-43.3%)**.
- **Kiểm chứng:** `node --check` sạch 100% · `node --test`: **`45/45 pass`** · `0 node_modules` · 100% ổ `D:`.
