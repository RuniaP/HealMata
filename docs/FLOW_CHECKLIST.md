# Bảng đối chiếu prototype ↔ app theo từng flow

Tạo ngày 2026-11-30 để kiểm bằng mắt từng màn. Cột "Tiêu đề app" lấy từ thanh tiêu đề tĩnh trong code; để trống nếu tiêu đề động hoặc màn không có thanh tiêu đề. Chỉ liệt kê bước của vai owner, caregiver (người dùng); bước của staff, finance, bác sĩ không thuộc app này. Một route prototype có thể gặp ở nhiều flow (ví dụ s12) nên xuất hiện lặp.


## Flow 01 · Khởi động và tài khoản

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| sta01 | Khởi động và kiểm tra phiên | owner | Kiểm tra phiên | Splash |  |  |
| s02 | Đăng nhập | owner | Đăng nhập | Login |  |  |
| s23 | Đăng ký email | owner | Tạo tài khoản | SignUp | Tạo tài khoản |  |
| s24 | Xác minh email | owner | Xác minh email | VerifyEmail | Xác minh email |  |
| s25 | Khôi phục tài khoản | owner | Khôi phục tài khoản | RecoverAccount, ResetPassword | Tìm lại tài khoản / Tạo mật khẩu mới | chữ khác prototype |
| s26 | Liên kết danh tính | owner | Liên kết đăng nhập | LinkAccount | Liên kết đăng nhập |  |
| s03 | Thiết lập hồ sơ | owner | Thiết lập hồ sơ | FirstSetup, ProfileCreate | Thiết lập hồ sơ / Tạo hồ sơ mới |  |
| s04 | Hôm nay | owner | Hôm nay | Today |  |  |

## Flow 02 · Tạo, sửa và dừng lịch thuốc

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s10 | Danh sách lịch thuốc | owner | Thuốc của tôi | Medication | Thuốc của tôi |  |
| s11 | Nhập lịch mới | owner | Tạo lịch thuốc | MedicationForm |  |  |
| s11-review | Xem lại lịch | owner | Xem lại lịch | MedicationReview | Xem lại lịch |  |
| s28 | Chi tiết lịch | owner | Chi tiết lịch thuốc | MedicationDetail | Chi tiết lịch thuốc |  |
| s11-edit | Chỉnh sửa lịch | owner | Sửa lịch thuốc | MedicationForm |  |  |
| s28 | Xác nhận dừng | owner | Chi tiết lịch thuốc | MedicationDetail | Chi tiết lịch thuốc |  |

## Flow 03 · Ghi nhận và hiệu chỉnh thuốc

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s12 | Chi tiết lần dùng | owner | Lần dùng thuốc | DoseDetail | Lần dùng thuốc |  |
| s12 | Xem lại ghi nhận | owner | Lần dùng thuốc | DoseDetail | Lần dùng thuốc |  |
| s13 | Lịch sử ghi nhận | owner | Lịch sử dùng thuốc | DoseHistory | Lịch sử dùng thuốc |  |
| s13-edit | Hiệu chỉnh | owner | Hiệu chỉnh lần dùng | DoseAmend | Hiệu chỉnh lần dùng |  |
| s13-edit | Xem lại hiệu chỉnh | owner | Hiệu chỉnh lần dùng | DoseAmend | Hiệu chỉnh lần dùng |  |

## Flow 04 · AI hỏi đáp và ghi nhận sức khỏe

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s14 | Lịch sử sức khỏe | owner | Sức khỏe của tôi | Health | Lịch sử sức khỏe | chữ khác prototype |
| s15 | Chọn loại ghi nhận | owner | Ghi nhận sức khỏe | HealthRecordType | Ghi nhận sức khỏe |  |
| s15-question | AI hỏi thăm sức khỏe | owner | Cảm nhận hôm nay | HealthCheckin | AI hỏi thăm sức khỏe | chữ khác prototype |
| s15-measure | Nhập số đo | owner | Nhập số đo | HealthMeasure | Nhập số đo |  |
| s15-review | Xem lại số đo | owner | Xem lại ghi nhận | HealthReview | Xem lại dữ liệu | chữ khác prototype |
| s15-ai-review | Xem lại câu trả lời AI | owner |  | HealthCheckinReview | Xem lại câu trả lời |  |
| s29 | Chi tiết và nguồn | owner | Chi tiết sức khỏe | HealthDetail | Chi tiết và nguồn | chữ khác prototype |
| s29-edit | Hiệu chỉnh số đo | owner | Hiệu chỉnh sức khỏe | HealthAmend | Hiệu chỉnh số đo | chữ khác prototype |
| s30 | Biểu đồ cơ bản | owner | Biểu đồ sức khỏe | HealthChart | Biểu đồ cơ bản | chữ khác prototype |

## Flow 05 · Mời và kết nối người thân

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s06 | Kết nối gia đình | owner | Gia đình và kết nối | Family | Gia đình và kết nối |  |
| s07 | Chọn quyền chia sẻ | owner | Mời người thân | FamilyInvite | Mời người thân |  |
| s07-review | Xem lại lời mời | owner | Xem lại lời mời | FamilyInviteReview | Xem lại lời mời |  |
| s07-share | Chia sẻ lời mời | owner | Lời mời của bạn | FamilyInviteShare | Lời mời của bạn |  |
| s08 | Người nhận phản hồi | caregiver | Lời mời kết nối | FamilyInvitationReceived | Lời mời kết nối |  |
| s09 | Chủ hồ sơ xác nhận | owner | Xác nhận người nhận | FamilyConfirmRecipient | Xác nhận người nhận |  |

## Flow 06 · Xem và nhập hộ trong quyền

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s05 | Chọn hồ sơ | caregiver | Chọn hồ sơ | ProfileSelect | Chọn hồ sơ |  |
| s16 | Hôm nay của người thân | caregiver | Hôm nay của mẹ | Today (SharedTodayScreen) |  |  |
| s12 | Ghi nhận thuốc hộ | caregiver | Lần dùng thuốc | DoseDetail | Lần dùng thuốc |  |
| s15-measure | Nhập số đo hộ | caregiver | Nhập số đo | HealthMeasure | Nhập số đo |  |
| s17 | Xem phạm vi được cấp | caregiver | Quyền kết nối | FamilyGrantDetail | Quyền kết nối |  |

## Flow 07 · Thu hồi quyền và rời kết nối

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s17 | Quyền hiện tại | owner | Quyền kết nối | FamilyGrantDetail | Quyền kết nối |  |
| s17-reduce | Chọn giảm quyền | owner | Giảm quyền chia sẻ | FamilyGrantReduce | Giảm quyền chia sẻ |  |
| s17-reduce | Xem lại giảm quyền | owner | Giảm quyền chia sẻ | FamilyGrantReduce | Giảm quyền chia sẻ |  |
| s17 | Ngừng chia sẻ | owner | Quyền kết nối | FamilyGrantDetail | Quyền kết nối |  |
| s17 | Người nhận rời kết nối | caregiver | Quyền kết nối | FamilyGrantDetail | Quyền kết nối |  |
| s16 | Góc nhìn sau mất quyền | caregiver | Hôm nay của mẹ | Today (SharedTodayScreen) |  |  |

## Flow 08 · Nhắc thuốc

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s18 | Cài đặt lời nhắc | owner | Lời nhắc thuốc | Notification | Lời nhắc thuốc |  |
| s18 | Giải thích quyền | owner | Lời nhắc thuốc | Notification | Lời nhắc thuốc |  |
| s37 | Thiết bị nhận nhắc | owner | Thiết bị nhận nhắc | ReminderDevices | Thiết bị nhận nhắc |  |
| s18-plan | Kết quả đặt nhắc | owner | Trạng thái lịch nhắc | ReminderPlan | Trạng thái lời nhắc | chữ khác prototype |
| s12 | Mở đúng lần dùng | owner | Lần dùng thuốc | DoseDetail | Lần dùng thuốc |  |

## Flow 09 · Offline, đồng bộ và đổi tài khoản

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s38 | Danh sách thao tác chờ | owner | Đồng bộ dữ liệu | Sync | Đồng bộ dữ liệu |  |
| s12 | Ghi nhận khi offline | owner | Lần dùng thuốc | DoseDetail | Lần dùng thuốc |  |
| s38 | Đồng bộ và kiểm kết quả | owner | Đồng bộ dữ liệu | Sync | Đồng bộ dữ liệu |  |
| s38-conflict | Xem lại xung đột | owner |  | SyncConflict | Cần xem lại dữ liệu |  |
| s19 | Đăng xuất còn dữ liệu | owner | Cá nhân | Account | Cá nhân |  |
| s02 | Đăng nhập tài khoản khác | owner | Đăng nhập | Login |  |  |

## Flow 10 · Xuất dữ liệu và xóa tài khoản

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s19-data | Dữ liệu và tài khoản | owner | Dữ liệu và tài khoản | DataAccount | Dữ liệu và tài khoản |  |
| s22 | Chọn phạm vi xuất | owner | Xuất dữ liệu gốc | ExportData | Xuất dữ liệu gốc |  |
| s22 | Xác nhận xuất | owner | Xuất dữ liệu gốc | ExportData | Xuất dữ liệu gốc |  |
| s22-status | Theo dõi và tải tệp | owner | Tệp dữ liệu của bạn | ExportStatus | Tệp dữ liệu của bạn |  |
| s21 | Tác động xóa tài khoản | owner | Xóa tài khoản | DeleteAccount | Xóa tài khoản |  |
| s21 | Xác nhận xóa | owner | Xóa tài khoản | DeleteAccount | Xóa tài khoản |  |
| s21-status | Theo dõi yêu cầu xóa | owner | Theo dõi yêu cầu xóa | DeletionStatus | Theo dõi yêu cầu xóa |  |

## Flow 11 · Việc chăm sóc và bàn giao

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s40 | Việc chăm sóc | owner | Việc chăm sóc | CareWorkList | Việc chăm sóc |  |
| s41 | Tạo việc | owner | Tạo việc chăm sóc | CareWorkCreate | Tạo việc chăm sóc |  |
| s43 | Nhận hoặc từ chối | caregiver | Lời mời nhận việc | CareWorkInvite | Lời mời nhận việc |  |
| s42 | Chi tiết việc | caregiver | Chi tiết việc chăm sóc | CareWorkDetail | Chi tiết việc chăm sóc |  |
| s45 | Gửi yêu cầu bàn giao | caregiver | Bàn giao việc | CareHandoff | Bàn giao việc |  |
| s46 | Người mới phản hồi | caregiver2 | Phản hồi bàn giao | CareHandoffRespond | Phản hồi bàn giao |  |
| s42 | Hoàn tất việc | caregiver2 | Chi tiết việc chăm sóc | CareWorkDetail | Chi tiết việc chăm sóc |  |
| s44 | Bảng gia đình | owner | Bảng chăm sóc gia đình | CareBoard | Bảng chăm sóc gia đình |  |
| s47 | Timeline | owner | Lịch sử phối hợp | CareTimeline | Lịch sử phối hợp |  |
| s48 | Nhắc phối hợp | owner | Nhắc phối hợp | CareReminders | Nhắc phối hợp |  |
| s42-assign | Phân công lại sau thay đổi quyền | owner | Phân công lại việc | CareReassign | Phân công lại việc |  |

## Flow 12 · AI phân tích và tạo báo cáo

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s31 | Phân tích theo thời gian | owner | Phân tích theo thời gian | ReportAnalysis | Phân tích & báo cáo | chữ khác prototype |
| s34 | Chọn và xem lại báo cáo | owner | Chuẩn bị báo cáo | ReportPrepare | Tạo báo cáo | chữ khác prototype |
| s32 | Danh sách job báo cáo | owner | Báo cáo của tôi | ReportList | Báo cáo đã lưu | chữ khác prototype |
| s33 | Chi tiết snapshot | owner | Chi tiết báo cáo | ReportDetail | Báo cáo | chữ khác prototype |
| s29 | Truy dữ liệu nguồn | owner | Chi tiết sức khỏe | HealthDetail | Chi tiết và nguồn | chữ khác prototype |
| s33-share | Xem lại tải/chia sẻ | owner | Xem lại tệp báo cáo | ReportShare | Chia sẻ báo cáo | chữ khác prototype |
| s31-ai-report | Xem trước báo cáo AI đầy đủ | owner |  | ReportPreview | Xem trước báo cáo |  |

## Flow 13 · Family Plus và khôi phục gói

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s35 | Quyền lợi và offer | owner | Family Plus | Subscription | Family Plus |  |
| s35-checkout | Kênh mua giả lập | owner | Xem lại gói đăng ký | PlusCheckout | Xem lại gói đăng ký |  |
| s36 | Xác minh quyền lợi | owner | Quản lý Family Plus | PlusManage | Quản lý Family Plus |  |
| s36 | Quản lý gia hạn | owner | Quản lý Family Plus | PlusManage | Quản lý Family Plus |  |
| s36-restore | Khôi phục giao dịch | owner | Khôi phục giao dịch | PlusRestore | Khôi phục giao dịch |  |

## Flow 14 · Chọn bác sĩ và đặt lịch

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s49 | Danh mục bác sĩ | owner | Tìm bác sĩ | DoctorSearch | Chọn bác sĩ | chữ khác prototype |
| s50 | Hồ sơ bác sĩ | owner | Hồ sơ bác sĩ | DoctorProfile | Hồ sơ bác sĩ |  |
| s51 | Người khám và khung giờ | owner | Người khám và khung giờ | BookingSlot | Chọn người và giờ | chữ khác prototype |
| s52 | Xem lại quote | owner | Xem lại trước thanh toán | BookingReview | Xem lại báo giá | chữ khác prototype |
| s53 | Thanh toán giả lập | owner | Thanh toán | BookingPayment | Thanh toán |  |
| s54 | Kết quả tiền và lịch | owner | Kết quả thanh toán và lịch | BookingResult | Kết quả đặt lịch | chữ khác prototype |
| s56 | Lịch đã xác nhận | owner | Chi tiết lịch tư vấn | BookingDetail | Chi tiết lịch tư vấn |  |

## Flow 15 · Đổi, hủy lịch và hoàn tiền

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s55 | Danh sách lịch | owner | Lịch tư vấn | BookingList | Lịch tư vấn |  |
| s56 | Chi tiết lịch hiện hành | owner | Chi tiết lịch tư vấn | BookingDetail | Chi tiết lịch tư vấn |  |
| s57 | Điều kiện và ảnh hưởng tiền | owner | Đổi hoặc hủy lịch | BookingManage | Đổi hoặc hủy lịch |  |
| s51-change | Chọn lịch thay thế | owner | Chọn lịch thay thế | BookingChange | Chọn lịch thay thế |  |
| s52-change | Xem lại thay đổi | owner | Xem lại thay đổi | BookingChangeReview | Xem lại thay đổi |  |
| s57 | Xác nhận hủy | owner | Đổi hoặc hủy lịch | BookingManage | Đổi hoặc hủy lịch |  |
| s58 | Theo dõi hoàn tiền | owner | Theo dõi hoàn tiền | BookingRefund | Theo dõi hoàn tiền |  |

## Flow 16 · Chuẩn bị, tham gia và tài liệu

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s59 | Chọn dữ liệu chia sẻ | owner | Chuẩn bị buổi tư vấn | ConsultPrepare | Chuẩn bị buổi tư vấn |  |
| s59 | Xem lại packet | owner | Chuẩn bị buổi tư vấn | ConsultPrepare | Chuẩn bị buổi tư vấn |  |
| s60 | Kiểm tra thiết bị | owner | Kiểm tra thiết bị | ConsultDevice | Kiểm tra thiết bị |  |
| s61 | Tham gia và nối lại | owner | Buổi tư vấn | ConsultCall | Buổi tư vấn |  |
| s62 | Kết quả sau phiên | owner | Sau buổi tư vấn | ConsultAfter | Sau buổi tư vấn |  |
| s63 | Nhận tài liệu | owner | Tài liệu tư vấn | ConsultDocument | Tài liệu tư vấn |  |

## Flow 17 · Phản ánh, hỗ trợ và kháng nghị

| Route prototype | Bước | Vai | Tiêu đề prototype | Màn trong app | Tiêu đề app | Ghi chú |
|---|---|---|---|---|---|---|
| s64 | Gửi phản ánh | owner | Gửi phản ánh | SupportCreate | Gửi phản ánh |  |
| s65 | Theo dõi và bổ sung | owner | Theo dõi phản ánh | SupportCases, SupportCaseDetail | Yêu cầu của tôi / Theo dõi phản ánh |  |
| s65 | Đọc kết quả | owner | Theo dõi phản ánh | SupportCases, SupportCaseDetail | Yêu cầu của tôi / Theo dõi phản ánh |  |
| s65-appeal | Gửi kháng nghị | owner | Kháng nghị quyết định | SupportAppeal | Kháng nghị quyết định |  |

## Flow 18 · Đối soát và chi trả

Không có bước nào của owner hoặc caregiver (toàn bộ là doctor, executor, finance, reviewer). Không có màn trong app người dùng.


## Các điểm lệch so với prototype cần bạn quyết

1. **Flow 14 · đặt lịch cho hồ sơ được chia sẻ.** Prototype (popup `representativeAccess` "Cần quyền đại diện đặt dịch vụ") chỉ cho chủ hồ sơ đặt cho chính mình; quyền chia sẻ gia đình và thanh toán không tự cấp quyền đặt hộ. App (`BookingSlotScreen`) cho chọn cả hồ sơ được chia sẻ còn hiệu lực. Cần chốt: giữ như app hay theo prototype. Nếu theo prototype thì bỏ hồ sơ được chia sẻ khỏi danh sách chọn và thêm popup này.
2. **Flow 9 · đăng xuất khi còn thao tác chờ và đang offline.** Prototype hiện popup "Đã có kết nối" với nút "Tiếp tục đồng bộ và đăng xuất" khi có mạng lại. App tự đồng bộ và đăng xuất ngay sau khi "Kết nối lại" thành công, không hiện popup xác nhận.
3. **Popup chung chưa có bản tương đương nguyên văn:** `accessDenied` "Bạn chưa có quyền thao tác", `versionConflict` "Dữ liệu đã thay đổi" (nút "Tải bản hiện tại"). App xử lý từng nơi bằng thông báo lỗi riêng hoặc màn xung đột đồng bộ.
4. **Điều khoản và riêng tư:** prototype có hai popup (`legalTerms`, `legalPrivacy`); app gộp thành một modal "Điều khoản và quyền riêng tư".
5. **Tiêu đề màn lệch chữ so với prototype (17 màn, thuộc Flow 1, 4, 8, 12, 14):** đánh dấu "chữ khác prototype" ở các bảng trên. Phần lớn là rút gọn hoặc đổi cách gọi cho thanh tiêu đề mobile. Flow 15, 16, 17 khớp tiêu đề.
6. **Phần mô phỏng:** cuộc gọi hình (Flow 16) và tệp minh chứng (Flow 17) chỉ là mô phỏng; chọn tệp thật chưa có.

## Trạng thái backend
Chỉ Flow 01–02 nối backend thật; Flow 03–17 chạy mock (cờ `BACKEND_HAS` trong `src/features/auth/utils/demoConfig.ts`). Flow 18 không có màn người dùng.
