# Phân tích và báo cáo (Flow 12): ghi chú kỹ thuật

Không cần cài thêm thư viện. Backend chưa có hợp đồng báo cáo, nên phần này chạy hoàn toàn trên máy từ các API hiện có.

## "AI" ở đây là gì
Phân tích là **tổng hợp có quy tắc** từ các lượt hỏi đáp sức khỏe đã lưu (Flow 04), không phải mô hình AI thật. Màn hình ghi rõ "Phân tích trên máy · Từ câu trả lời đã lưu" (`analyzer: on-device-1`). Nội dung là tóm tắt theo dữ liệu, **không chẩn đoán, không lời khuyên điều trị** (có ghi chú trong báo cáo). Khi có dịch vụ AI thật phía backend, thay `createReportService` bằng lời gọi job báo cáo; DTO `ReportDto` đã tách phần phân tích (`analysis`, `previous`).

## Cách tính
- Chỉ dùng lượt hỏi đáp (`CHECKIN`) có đáp án. Ngày theo múi giờ hồ sơ.
- Mỗi ngày: với từng câu (ngủ, chất lượng ngủ, vận động, cảm nhận, căng thẳng) lấy câu trả lời hợp lệ **gần nhất** trong ngày; biểu hiện (đau đầu, mệt mỏi, khác) gộp mọi lượt trong ngày. Ngày không có dữ liệu để **trống** (không bù 0).
- Điểm theo dõi mẫu: trung bình của chất lượng ngủ `(x−1)×25`, vận động `min(100, phút/30×100)`, cảm nhận `(x−1)×25`, cân bằng căng thẳng `(5−x)×25`. Thiếu một nhóm thì hiện "Chưa đủ dữ liệu", không đoán. Mốc 30 phút là tham số minh họa.
- "Yếu tố cùng xuất hiện": số ngày có biểu hiện được ghi cùng mức căng thẳng tự báo 4 hoặc 5.
- So sánh giấc ngủ với kỳ liền trước cùng độ dài, chỉ hiện khi **mỗi kỳ có ít nhất 3 ngày** trả lời về giấc ngủ.
- Kỳ báo cáo: 3, 7, 30, 60 hoặc 90 ngày; khoảng ngày phải đúng số ngày của kỳ và kết thúc không sau hôm nay.

## Báo cáo đã lưu
- "Tạo báo cáo" ghi yêu cầu (đang xử lý), phân tích, rồi lưu bản sẵn sàng. Bản đã lưu **giữ nguyên nội dung** tại thời điểm tạo, không đổi khi dữ liệu nguồn được sửa sau đó; bản chỉ giữ mã các lượt nguồn, bản ghi gốc vẫn nằm trong lịch sử sức khỏe.
- Lưu trong kho bảo mật (`expo-secure-store`), chia thành mảnh nhỏ vì mỗi giá trị bị giới hạn kích thước; tách theo tài khoản; tối đa 10 báo cáo mỗi tài khoản (cũ nhất bị bỏ). Báo cáo "đang xử lý" bị bỏ dở quá 2 phút (app bị tắt) thì thành lỗi để tạo lại.
- Đăng xuất hoặc đổi tài khoản không hiện báo cáo của tài khoản khác. Yêu cầu xóa tài khoản (Flow 10) xóa các báo cáo đã lưu trên máy.

## Chia sẻ
"Tải báo cáo đầy đủ" đưa **văn bản** báo cáo ra khay chia sẻ của hệ điều hành (không kèm biểu đồ). Muốn tệp PDF hoặc HTML thật: dùng `expo-print` và `expo-sharing` rồi thay `shareReportText` (cùng chữ ký). Bản tải ra ngoài app do người dùng tự quản lý.

## Quyền
Cần quyền xem sức khỏe (hồ sơ của mình, hoặc hồ sơ được chia sẻ có quyền sức khỏe). Báo cáo của hồ sơ được chia sẻ lưu trong tài khoản của người xem.

## Chưa làm
1. Phần "trao đổi cùng chuyên gia" của prototype (đặt lịch tư vấn) chưa có tính năng tư vấn nên không đưa vào báo cáo.
2. Báo cáo do server dựng, có hạn tải và đồng bộ giữa nhiều máy.
3. Biểu đồ chỉ có trong app, chưa nằm trong bản chia sẻ.
