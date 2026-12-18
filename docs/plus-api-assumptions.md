# Giả định API: Family Plus và khôi phục gói (Flow 13)

Backend chưa có phần này; app chạy mock (`BACKEND_HAS.plus = false`) với **kênh cửa hàng mô phỏng**. Khi backend chốt: chỉnh `src/features/plus/api/plusApi.ts` rồi đổi cờ sang `true`.

## Nguyên tắc
- **Quyền lợi do server xác minh.** App chỉ gửi biên nhận cửa hàng và hiển thị kết quả; không tự cấp quyền lợi, không tin trạng thái phía máy.
- Plus **không** cấp thêm quyền truy cập hồ sơ người thân; ghi thuốc, nhập sức khỏe, biểu đồ cơ bản, xuất dữ liệu gốc và báo cáo vẫn dùng được khi không có Plus (hiện app không khóa tính năng nào theo Plus).
- Hủy gia hạn không mất quyền lợi trong kỳ đã thanh toán và **không tự tạo yêu cầu hoàn tiền**.

## Endpoint (giả định, theo kiểu Flow 02: Bearer, Idempotency-Key)
| Việc | Giả định |
|---|---|
| Xem quyền lợi | `GET /account/family-plus` → `EntitlementDto` |
| Gửi giao dịch vừa mua | `POST /account/family-plus/purchases` `{store_receipt}` → `PENDING` |
| Kiểm tra xác minh | `POST /account/family-plus/verify` → `ACTIVE` khi giao dịch hợp lệ |
| Tắt gia hạn tự động | `POST /account/family-plus/cancel-renewal` |
| Khôi phục giao dịch | `POST /account/family-plus/restore` `{store_receipt}` |

`EntitlementDto`: `status` (`INACTIVE`, `PENDING`, `ACTIVE`, `CANCELLED`, `REFUNDED`), `transaction_ref`, `verified`, `renew`, `expires_on` (YYYY-MM-DD, dùng được đến hết ngày này), `price_vnd` (59000), `period` (`MONTHLY`).
- `CANCELLED`: đã tắt gia hạn nhưng còn quyền lợi đến `expires_on`. Quá `expires_on` mà không gia hạn thì `INACTIVE`.
- Khôi phục: chỉ giao dịch gắn với tài khoản cửa hàng và tài khoản HealMata tương ứng. Tìm thấy → `ACTIVE`; không có → `INACTIVE`; đã hoàn hoặc thu hồi → `REFUNDED` (không có quyền lợi).
- Lỗi: `VALIDATION_FAILED` (422, biên nhận trống hoặc sai định dạng), `RESOURCE_STATE_CONFLICT` (409: đã có gói đang chờ xác minh hoặc còn hiệu lực; hoặc tắt gia hạn khi chưa có gói đã xác minh). Cùng `Idempotency-Key` trả lại kết quả cũ.

## Mua trong ứng dụng thật
Bản này chưa tích hợp cửa hàng ứng dụng. Cần SDK mua trong ứng dụng (ví dụ `react-native-iap` hoặc RevenueCat, đều cần development build) để lấy biên nhận, rồi gửi `store_receipt` lên server xác minh với Apple, Google. Phần `simulatedStoreReceipt` và các nút "mô phỏng" chỉ hiện khi chạy mock. Khi có SDK, thay `canSimulateStore` và nút mua ở `PlusCheckoutScreen`; các lệnh khác giữ nguyên.

## Mock và thử nghiệm
Mua mô phỏng → "Đang xác minh" → "Kiểm tra trạng thái xác minh" → "Đang hiệu lực" (1 tháng, gia hạn bật). Màn khôi phục có ô "Kết quả cửa hàng để test" (tìm thấy, không có giao dịch, đã hoàn hoặc thu hồi), chỉ hiện khi chạy mock.

## Ngoài phạm vi app
Đối soát Family Plus (ops06 của prototype) là màn nội bộ của bộ phận tài chính, không có trong app người dùng.
