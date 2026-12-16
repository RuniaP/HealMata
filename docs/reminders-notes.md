# Nhắc thuốc (Flow 08): ghi chú kỹ thuật

## Cài đặt (bắt buộc)
```powershell
npx expo install expo-notifications
npx expo start -c
```
Nhắc thuốc dùng thông báo cục bộ nên chạy được cả khi backend chưa có Flow 08. Trên Android, thông báo cục bộ cần development build hoặc APK (Expo Go bị giới hạn một số chức năng thông báo); khi build APK bằng EAS thì không cần thêm gì.

## Cách hoạt động
- Lời nhắc được đặt trên thiết bị này cho **3 ngày tới** (tối đa 60 lời nhắc, vì iOS giữ tối đa 64 thông báo cục bộ). Vì vậy kế hoạch được làm mới: khi mở app, khi app quay lại từ nền, sau khi tạo, sửa hoặc dừng lịch, và khi bấm "Cập nhật lời nhắc".
- Lịch đã dừng (STOPPED) không có lời nhắc. Lịch thuốc lấy từ `medicationService` (backend thật hoặc mock), chỉ của các hồ sơ của chính mình.
- Nội dung thông báo: tiêu đề "HealMata", nội dung "Đến giờ dùng thuốc theo lịch của bạn." (không tên thuốc, không liều). Dữ liệu đi kèm chỉ có mã hồ sơ, lịch, lần dùng.
- Mở thông báo chỉ **điều hướng** tới lần dùng (s12); ghi nhận thuốc là thao tác riêng.
- Tùy chọn bật/tắt và kết quả đặt gần nhất lưu theo tài khoản trên máy (`expo-secure-store`). Đăng xuất hoặc đổi tài khoản: hủy mọi lời nhắc đã đặt trên máy.
- "Cần cập nhật" khi đã bật mà chưa đặt, kế hoạch quá 24 giờ, hoặc hệ điều hành đã xóa các lời nhắc (khởi động lại, cài lại).
- Không có cách nào xác nhận thông báo đã thực sự hiện; màn s18-plan nói rõ điều này.

## Giả định và việc còn lại
1. Mã lần dùng trong thông báo theo định dạng của mock (`occ_<scheduleId>_<ngày>_<giờ>`). Khi backend có lần dùng thật (Flow 03), lấy mã từ API Hôm nay thay vì tự dựng.
2. "Thiết bị nhận" giữa nhiều máy cần backend lưu danh sách thiết bị; hiện chỉ quản lý được thiết bị này.
3. Chưa có nhắc lại khi quên, hay chọn giờ yên tĩnh.
