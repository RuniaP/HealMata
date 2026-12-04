# Giả định API: Xuất dữ liệu và xóa tài khoản (Flow 10)

Backend (API_HANDOFF_FRONTEND) chưa có phần này. App chạy mock cho xóa tài khoản (`BACKEND_HAS.account = false`). Khi backend chốt: chỉnh `src/features/account/api/accountApi.ts` rồi đổi cờ sang `true`.

## Xuất dữ liệu (HM-SCR-22)
Không dùng API riêng: app dựng tệp JSON ngay trên máy từ các API đã có (danh sách lịch thuốc, lịch sử ghi nhận thuốc kèm dấu vết hiệu chỉnh, bản ghi sức khỏe) trong khoảng ngày được chọn (tối đa 366 ngày), tại một "mốc dữ liệu" (cutoff). Tệp không được ghi ra ổ đĩa của app; người dùng đưa ra ngoài qua khay chia sẻ của hệ điều hành. Chỉ chủ hồ sơ (hồ sơ của chính mình) xuất được. Thao tác chỉ lưu trên máy, chưa đồng bộ, không có trong tệp (ghi chú trong `notes`).
Nếu sau này cần tệp xuất do server dựng (job bất đồng bộ như prototype: `PROCESSING` rồi `READY`, có hạn tải), cần backend bổ sung `POST /account/exports` và `GET /account/exports/{id}`.

## Xóa tài khoản (HM-SCR-21)
| Việc | Giả định |
|---|---|
| Gửi yêu cầu | `POST /account/deletion-requests` (Bearer + `Idempotency-Key`), body `{"confirmation":"XOA"}` → 202 `{request_id, status, stores{profile,health,files}, received_at, updated_at}` |
| Theo dõi | `GET /account/deletion-requests/{request_id}` **không cần Bearer** (mã yêu cầu là kênh theo dõi sau khi phiên bị khóa) |

- `status`: `PROCESSING` hoặc `COMPLETE`; `stores`: từng kho dữ liệu (hồ sơ hoạt động, dữ liệu sức khỏe, kho tệp) đã xử lý xong chưa.
- Khi tiếp nhận hợp lệ, server phải: khóa mọi phiên và thu hồi refresh token, thu hồi các quyền chia sẻ liên quan (cả chiều đi và chiều đến), ngừng công việc tương lai (nhắc, báo cáo), và không nhận thêm thao tác chờ đồng bộ của tài khoản này sau khi khóa. Lỗi: `VALIDATION_FAILED` (422, sai chữ xác nhận), `RESOURCE_NOT_FOUND` (404, mã yêu cầu lạ).
- Tiếp nhận yêu cầu chưa có nghĩa mọi kho đã xử lý xong. Chính sách giữ lại thực tế cần chốt trước vận hành (prototype ghi rõ điều này).
- Phía app, sau khi server tiếp nhận: lưu mã yêu cầu trên máy, hủy lời nhắc đã đặt, bỏ thao tác chờ đồng bộ của tài khoản này, bỏ tệp xuất trong bộ nhớ, rồi đăng xuất và hiện màn theo dõi. Gửi lỗi (mất mạng, bị từ chối) thì không đổi gì ở máy; gửi lại dùng cùng `Idempotency-Key` nên không tạo yêu cầu thứ hai.
- Mock: mỗi lần kiểm tra tiến độ, bộ phận riêng tư (OPS-04 của prototype) xử lý thêm một kho; sau 3 lần là `COMPLETE`.

## Việc còn lại
1. Đăng nhập lại bằng tài khoản đã yêu cầu xóa: backend cần trả lỗi rõ (ví dụ `ACCOUNT_DELETION_PENDING`) để app báo đúng; app chưa xử lý riêng.
2. Hủy yêu cầu xóa trong thời gian chờ (nếu chính sách cho phép) chưa có trong prototype nên chưa làm.
