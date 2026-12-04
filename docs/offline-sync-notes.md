# Offline và đồng bộ (Flow 09): ghi chú kỹ thuật

Không cần cài thêm thư viện. Hàng đợi dùng `expo-secure-store` (đã có trong dự án), không dùng thư viện mạng riêng.

## Phát hiện offline
- Không có thư viện theo dõi mạng. App suy ra trạng thái từ kết quả gọi mạng: có phản hồi (kể cả lỗi HTTP) là **online**; mất mạng (fetch lỗi, không phải timeout) là **offline**. Timeout không đổi trạng thái vì chưa rõ nguyên nhân.
- Khi đang offline thật, app kiểm tra lại mỗi 15 giây bằng `GET /auth/health` và tự đồng bộ khi có mạng lại. Ở bản mock, dùng nút "Test: giả lập offline" trong màn Đồng bộ (chỉ hiện khi chạy dev).

## Thao tác được lưu khi offline
Giống prototype: **Ghi nhận thuốc** (`DOSE_CONFIRM`) và **Ghi nhận sức khỏe** (số đo và lượt hỏi đáp, `HEALTH_RECORD`) của chủ hồ sơ; **Hoàn tất việc chăm sóc** (`CARE_COMPLETE`, Flow 11) của người hiện hành, cả trên hồ sơ được chia sẻ. Hiệu chỉnh, sửa hoặc dừng lịch, mời người thân cần kết nối. Nhập hộ trên hồ sơ được chia sẻ (ghi nhận thuốc, số đo) gửi trực tiếp, không lưu offline.
- Gửi được thì gửi ngay. Mất mạng hoặc timeout khi gửi thì lưu trên máy kèm **Idempotency-Key cố định** (chính là mã thao tác). Gửi lại bao nhiêu lần server cũng chỉ ghi một lần (theo hợp đồng backend Flow 02), nên timeout rồi gửi lại là an toàn.
- Cùng ý định (cùng lần dùng, cùng lượt hỏi đáp) không tạo thao tác thứ hai. Tối đa 30 thao tác chờ mỗi tài khoản.

## Đồng bộ
- Lần lượt theo thứ tự tạo, chỉ cho **một tài khoản** (tài khoản đang đăng nhập). Thao tác của tài khoản khác nằm nguyên trong kho, không hiện và không bị gửi.
- Kết quả từng thao tác: gửi xong thì gỡ; **409 (đổi phiên bản hoặc đã xác nhận ở nơi khác)** → `CONFLICT`, không ghi đè tự động, người dùng "Tải lại bản hiện tại" rồi tự tạo thay đổi có chủ ý; **403, 404, 422** → `FAILED`; **5xx** → thử lại, sau 5 lần mới `FAILED`, và dừng không gửi dồn; **401** → dừng và báo hết phiên; **mất mạng** → dừng, giữ nguyên.
- Tự đồng bộ khi mở app, khi app quay lại từ nền, khi có mạng trở lại. Cũng có nút "Đồng bộ ngay".

## Đăng xuất và đổi tài khoản
- Còn thao tác chờ thì hiện popup HM-POP-08: **Đồng bộ trước** (đăng xuất khi gửi hết), **Đăng xuất và bỏ phần chưa gửi** (bỏ thao tác trên máy; không hoàn tác phía server), **Ở lại**.
- Không có thao tác chờ thì đăng xuất như bình thường. Đăng nhập tài khoản khác: không thấy dữ liệu chờ của tài khoản trước. Đăng nhập lại đúng tài khoản cũ thì các thao tác còn nguyên.

## Giả định và việc còn lại
1. Backend phải xử lý `Idempotency-Key` và `expected_version` cho Ghi nhận thuốc và sức khỏe như Flow 02 (hiện các API này là mock).
2. Phần "Thiết bị nhận" của Flow 08 chưa nối với hàng đợi này. Khi gửi yêu cầu xóa tài khoản (Flow 10), các thao tác chờ của tài khoản đó bị bỏ và không tự gửi sau khi khóa.
3. Chưa có lịch hiệu chỉnh ghi nhận offline.
