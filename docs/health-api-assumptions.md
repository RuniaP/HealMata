# Giả định API Sức khỏe (Flow 04) — chưa có hợp đồng

Backend Handoff v1.1 chỉ đặc tả API cho Flow 01–03. Flow 04 (AI hỏi đáp và ghi nhận sức khỏe) nằm ở "Đợt 1" của bản đồ flow nhưng
CHƯA có đường dẫn, request, response. Mô hình khái niệm theo handoff: CheckInSession, CheckInAnswer, QuestionBankVersion, HealthRecord, HealthRevision.
Toàn bộ giả định nằm trong `src/features/health/api/healthApi.ts` và `types/healthTypes.ts`.

## Đường dẫn giả định (theo kiểu Flow 02)
| Màn | API |
|---|---|
| s14 Danh sách | GET /v1/profiles/{profileId}/health-records?from&to |
| s15-measure/review Lưu số đo | POST /v1/profiles/{profileId}/health-records (Idempotency-Key) |
| s15-ai-review Lưu lượt hỏi đáp | cùng endpoint, kind=CHECKIN, client_entry_id (cùng lượt chỉ một bản ghi) |
| s29 Chi tiết | GET /v1/profiles/{profileId}/health-records/{recordId} |
| s29-edit Hiệu chỉnh | POST /v1/profiles/{profileId}/health-records/{recordId}/revisions {expected_version, value, measured_at, reason} |

## Cần xác nhận
1. Hình dạng HealthRecord: metric/value/unit/measured_at/source/actor_name/version/revisions/answers/questionnaire_version.
2. Huyết áp lưu chuỗi "118 / 76" hay hai trường số (systolic/diastolic).
3. Ngân hàng câu hỏi có phiên bản: app đang dùng bộ `demo-1` cố định (7 câu), đáp án lưu theo MÃ (feeling 1–5, symptom none/headache/fatigue/other...).
   Backend "AI chọn câu hỏi" có thể trả câu hỏi động, khi đó cần thêm GET câu hỏi tiếp theo.
4. Nguồn dữ liệu: SELF_ENTRY, EXTERNAL_DEVICE, CAREGIVER_ENTRY, SELF_REPORT.
5. Múi giờ: measured_at gửi kèm offset (+07:00) của múi giờ hồ sơ; chỉ có offset cố định cho Việt Nam và Singapore.
6. Biểu đồ (s30) hiện tự dựng từ danh sách 7 ngày; có thể cần API tổng hợp riêng (thuộc Flow 12 báo cáo).

## Câu hỏi AI: bản cơ bản và hướng áp dụng AI
- App đang dùng bộ câu hỏi cơ bản cố định `demo-1` (6 câu, thêm câu "mức khó chịu" khi chọn một biểu hiện), đáp án lưu theo mã.
- Giao diện lấy câu hỏi qua `CheckinQuestionSource` (`features/health/utils/checkinQuestionSource.ts`). Khi áp dụng AI, chỉ cần thay `staticQuestionSource`
  bằng nguồn lấy câu hỏi tiếp theo từ server (AI chọn hoặc hỏi thêm theo các đáp án đã có), màn hình không phải đổi.
- Đáp án đã chọn và phiên bản bộ câu hỏi (`questionnaire_version`) được gửi kèm khi lưu để backend truy vết.

## Luồng Mục 4 theo prototype v1.3 (đã làm đủ)
| Luồng | Màn hình |
|---|---|
| AI hỏi đáp → Xem lại → Lưu | HM-SCR-14 Lịch sử sức khỏe → HM-SCR-15 Chọn loại ghi nhận (từ Hôm nay) hoặc nút "Bắt đầu hỏi đáp" → AI hỏi thăm sức khỏe → Xem lại câu trả lời → Lịch sử |
| Nhập số đo | Nhập số đo → Xem lại dữ liệu → Lịch sử |
| Xem nguồn và hiệu chỉnh | Lịch sử → Chi tiết và nguồn → Hiệu chỉnh số đo → Chi tiết và nguồn |
| Xem biểu đồ cơ bản | Lịch sử → Biểu đồ cơ bản → Chi tiết và nguồn |

- Nháp lượt hỏi đáp lưu theo tài khoản + hồ sơ (trong bộ nhớ, mất khi tắt app); thoát giữa chừng rồi vào lại vẫn đúng câu đang dở; lưu xong thì lần sau là lượt mới.
- Lưu lượt hỏi đáp dùng entryId làm Idempotency-Key và client_entry_id. Lỗi mạng/timeout → trạng thái "Chưa rõ kết quả" → "Kiểm tra kết quả" gửi lại cùng khóa.
- Chưa làm (thuộc mục khác): báo cáo AI nhiều kỳ (s31, Mục 12), ghi nhận khi offline, lưu nháp bền qua lần mở app.
