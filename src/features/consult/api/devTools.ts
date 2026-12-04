import { shouldMock } from '../../auth/utils/demoConfig';
import { bookingMock } from '../../booking/api/bookingApiMock';
import { consultMock } from './consultApiMock';

/** Công cụ thử cho bản mock: giả lập gián đoạn kết nối và thao tác phía bác sĩ (app người dùng không làm được các việc này). */
export const canSimulateDoctor = () => __DEV__ && shouldMock('consult');

const ensure = (bookingId: string) => {
  const b = bookingMock.bookings.find((x) => x.booking_id === bookingId);
  if (!b) throw new Error('Không có lịch ' + bookingId);
  return b;
};
const session = (bookingId: string) => {
  ensure(bookingId);
  let s = consultMock.sessions.get(bookingId);
  if (!s) {
    s = { booking_id: bookingId, status: 'WAITING', joined_at: null, ended_at: null, service_confirmed: false };
    consultMock.sessions.set(bookingId, s);
  }
  return s;
};
const doc = (bookingId: string) => {
  const b = ensure(bookingId);
  let d = consultMock.docs.get(bookingId);
  if (!d) {
    d = { booking_id: bookingId, status: 'NOT_PUBLISHED', version: 0, title: '', body: '', author_name: b.doctor_name, published_at: null, previous_versions: 0 };
    consultMock.docs.set(bookingId, d);
  }
  return d;
};

export function simulateInterruption(bookingId: string): void {
  const s = session(bookingId);
  if (s.status === 'CONNECTED') s.status = 'INTERRUPTED';
}
export function simulateServiceConfirmed(bookingId: string): void {
  session(bookingId).service_confirmed = true;
}
const SAMPLE_BODY = 'Nội dung minh họa: trao đổi về thói quen ngủ và lịch dùng thuốc buổi sáng. Gợi ý ghi nhận giấc ngủ mỗi ngày trong hai tuần để mang theo lần tư vấn sau.';
export function simulatePublishDocument(bookingId: string): void {
  const d = doc(bookingId);
  if (d.status === 'PUBLISHED') return;
  Object.assign(d, { status: 'PUBLISHED', version: 1, title: 'Tóm tắt buổi tư vấn', body: SAMPLE_BODY, published_at: new Date(bookingMock.now()).toISOString() });
}
/** Hiệu chỉnh tài liệu đã công bố: bảo lưu phiên bản trước (cần lý do ở phía bác sĩ). */
export function simulateAmendDocument(bookingId: string): void {
  const d = doc(bookingId);
  if (d.status !== 'PUBLISHED') return;
  Object.assign(d, { version: d.version + 1, previous_versions: d.previous_versions + 1, body: `${SAMPLE_BODY}\n\nBổ sung: hẹn theo dõi lại sau hai tuần.`, published_at: new Date(bookingMock.now()).toISOString() });
}
