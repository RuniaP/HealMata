# Giả định API: Flow 03 (Ghi nhận và hiệu chỉnh thuốc)

Backend (API_HANDOFF_FRONTEND) mới có Flow 02 phần lịch thuốc. Flow 03 và "Hôm nay" chưa có nên app chạy mock. Dưới đây là hợp đồng giả định, cùng kiểu Flow 02 (Bearer, `Idempotency-Key` cho lệnh ghi, `expected_version`). Khi backend chốt: chỉnh `src/features/medication/api/medicationApi.ts`, types, rồi đổi `BACKEND_HAS.doses` sang `true`.

## Endpoint
| Việc | Giả định |
|---|---|
| Chi tiết lần dùng (s12) | `GET /profiles/{profileId}/dose-occurrences/{occurrenceId}` |
| Ghi nhận, hiệu chỉnh, bỏ xác nhận nhầm | `POST /profiles/{profileId}/dose-occurrences/{occurrenceId}/events` |
| Lịch sử (s13) | `GET /profiles/{profileId}/dose-history?from=YYYY-MM-DD&to=YYYY-MM-DD` |

## Sự kiện (mỗi hiệu chỉnh là MỘT SỰ KIỆN MỚI, bản gốc và dấu vết giữ nguyên)
| `type` | Điều kiện | Trường |
|---|---|---|
| `CONFIRM_TAKEN` | lần dùng chưa xác nhận | `expected_version`, `reported_taken_at` |
| `AMEND_TAKEN` (sửa giờ tự báo, s13-edit) | đang xác nhận | `expected_version`, `reported_taken_at`, `reason` |
| `RETRACT_CONFIRMATION` (bỏ xác nhận nhầm) | đang xác nhận | `expected_version`, `reason` |

- `reported_taken_at`: ISO có offset theo múi giờ của lần dùng (ví dụ `2026-11-12T08:10:00+07:00`), không ở tương lai.
- Sau `RETRACT_CONFIRMATION` lần dùng về `NOT_REPORTED` (cho ghi nhận lại). Bỏ xác nhận nhầm không kết luận người dùng chưa dùng thuốc.
- `allowed_actions`: chưa xác nhận → `["CONFIRM_TAKEN"]`; đang xác nhận → `["AMEND_TAKEN","RETRACT_CONFIRMATION"]`.
- Event trả về thêm `reason`. Lỗi: `VERSION_CONFLICT` (409), `RESOURCE_STATE_CONFLICT` (409: ghi nhận khi đã xác nhận, hoặc hiệu chỉnh khi chưa xác nhận), `VALIDATION_FAILED` (422: thiếu `reason` hoặc `reported_taken_at`).
- Cùng `Idempotency-Key` + cùng nội dung → trả lại kết quả cũ. App tạo khóa mới khi nội dung hiệu chỉnh đổi.
