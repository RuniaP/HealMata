# Chạy app với back-end dev (Node) cho Flow 03–17

Back-end dev nằm ở thư mục `healmata-backend` (README riêng). Nó phục vụ **toàn bộ API mà app dùng**, chạy trên database PostgreSQL `healmata_local`. Mặc định app vẫn dùng mock cho Flow 03–17 và backend thật (Render) cho Flow 01–02; làm theo dưới đây để chuyển sang back-end dev.

## 1. Chạy back-end
Làm theo README của `healmata-backend` (cài, `npm run db:setup`, `npm run db:passwords`, `npm run db:seed-doctors`, `npm start`). Kiểm tra: `Invoke-RestMethod http://localhost:3000/health`.

## 2. Cấu hình app
Tạo hoặc sửa file `.env` ở thư mục gốc dự án app (không commit):
```
EXPO_PUBLIC_USE_MOCK_AUTH=false
EXPO_PUBLIC_BACKEND_FULL=true
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.10:3000/api/v1
```
| Biến | Ý nghĩa |
|---|---|
| `EXPO_PUBLIC_USE_MOCK_AUTH=false` | đăng nhập và phiên dùng API thật (không dùng tài khoản demo) |
| `EXPO_PUBLIC_BACKEND_FULL=true` | **mọi** chức năng (thuốc, Hôm nay, sức khỏe, gia đình, chăm sóc, Plus, tài khoản, đặt lịch, tư vấn, hỗ trợ) dùng API thật thay vì mock |
| `EXPO_PUBLIC_API_BASE_URL` | địa chỉ back-end, kết thúc bằng `/api/v1` |

Chọn địa chỉ theo nơi chạy app:
- **Điện thoại thật (Expo Go)**: dùng IP của máy chạy back-end trong cùng Wi-Fi (`ipconfig`, dòng IPv4), ví dụ `http://192.168.1.10:3000/api/v1`. Cho phép cổng 3000 qua Windows Firewall.
- **Android Emulator**: `http://10.0.2.2:3000/api/v1`.
- **iOS Simulator**: `http://localhost:3000/api/v1`.

Khởi động lại Metro **kèm xóa cache** (biến môi trường được nhúng lúc build): `npx expo start -c`.

Muốn quay lại mock: xóa ba biến trên (hoặc đặt `EXPO_PUBLIC_BACKEND_FULL=false`).

## 3. Đăng nhập
- Tài khoản seed (sau `npm run db:passwords`): `mai@healmata.example.test` (và `minh`, `lan`, `hoa`, `linh`), mật khẩu `CorrectPassword123!`.
- Backend chưa có đăng ký email. Tạo tài khoản thử bằng `POST /api/v1/dev/register` (xem README back-end), rồi đăng nhập bằng email, mật khẩu.
- Nút Google/Facebook cần token thật nên chưa dùng được với back-end dev.

## 4. Khác với chạy mock
- Các nút **"Test:"** (giả lập bác sĩ, nhân viên hỗ trợ, gián đoạn kết nối) biến mất vì chỉ có ở mock. Thay bằng endpoint `/dev/*` của back-end (PowerShell trong README).
- Thanh toán đặt lịch và biên nhận Family Plus được **back-end mô phỏng** (thành công ngay).
- Dữ liệu nằm trong PostgreSQL nên **còn nguyên sau khi tắt app** và dùng chung giữa các tài khoản (ví dụ lời mời gia đình giữa `mai@` và `minh@`).
- Báo cáo, nhắc thuốc, xuất dữ liệu vẫn nằm trên máy (chưa có API).
- Bản build độc lập (APK/IPA) trên Android chặn HTTP thường: dùng HTTPS (tunnel hoặc deploy) hoặc cho phép cleartext. Expo Go khi dev không bị chặn.

## 5. Kiểm hợp đồng app ↔ back-end
Cần back-end đang chạy và thư mục `healmata-backend` nằm cạnh dự án app (hoặc đặt `HEALMATA_SCHEMAS`):
```powershell
npm i -D ajv ajv-formats
npx tsx test/backend-contract.test.ts          # kỳ vọng: 13/13 đạt
# địa chỉ khác:  $env:HEALMATA_API = 'http://localhost:3000/api/v1'
```
Kịch bản dùng chính các hàm API thật của app (`authApi`, `scheduleApi`, `healthApi`, `familyApi`, `careApi`, `bookingApi`, `consultApi`, `supportApi`, `plusApi`, `accountApi`...), tự tạo tài khoản mới mỗi lần và kiểm mọi phản hồi theo schema sinh từ kiểu DTO của app. Chỉ dùng với database local.

## 6. Xử lý sự cố
| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| App báo lỗi mạng khi đăng nhập | sai IP/cổng, back-end chưa chạy, tường lửa chặn cổng 3000, quên `npx expo start -c` |
| `401` ngay sau đăng nhập | đồng hồ máy lệch nhiều so với server, hoặc `JWT_SECRET` đổi giữa hai lần chạy |
| Hôm nay trống | chưa có lịch thuốc, hoặc hồ sơ đang chọn không có lịch (lịch seed nằm ở hồ sơ của `mai@`) |
| Đặt lịch báo không có bác sĩ | chưa chạy `npm run db:seed-doctors` |
| `501` ở thanh toán, đăng nhập mạng xã hội | back-end đang chạy với `NODE_ENV=production` (tắt mô phỏng) |
