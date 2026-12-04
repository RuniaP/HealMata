const pad = (n: number) => String(n).padStart(2, '0');

/** Giờ:phút của một thời điểm theo múi giờ cho trước. Nếu thiết bị không hỗ trợ Intl múi giờ thì dùng giờ máy. */
export function formatTimeInZone(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  try {
    return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone }).format(date);
  } catch {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}

/** Ngày dd/MM/yyyy theo múi giờ cho trước (dự phòng: giờ máy). */
export function formatDateInZone(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--/--/----';
  try {
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone }).format(date);
  } catch {
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  }
}

/** Ngày YYYY-MM-DD theo giờ máy. TODO: tính theo múi giờ của hồ sơ khi backend chốt chính sách múi giờ. */
export function todayDateString(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const TZ_OFFSETS: Record<string, string> = { 'Asia/Ho_Chi_Minh': '+07:00', 'Asia/Singapore': '+08:00' };

/** Offset dạng +07:00 của múi giờ (các múi giờ app hỗ trợ). Múi giờ lạ thì dùng offset của thiết bị. */
export function tzOffsetString(timeZone: string, now = new Date()): string {
  if (TZ_OFFSETS[timeZone]) return TZ_OFFSETS[timeZone];
  const total = -now.getTimezoneOffset();
  const sign = total >= 0 ? '+' : '-';
  const abs = Math.abs(total);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** Ghép ngày YYYY-MM-DD và giờ HH:mm theo múi giờ thành chuỗi ISO có offset (ví dụ 2026-11-12T08:05:00+07:00). */
export function zonedDateTimeToIso(date: string, time: string, timeZone: string): string {
  return `${date}T${time}:00${tzOffsetString(timeZone)}`;
}

/** Ngày YYYY-MM-DD của một thời điểm theo múi giờ cho trước (dự phòng: giờ máy). */
export function dateInZone(iso: string, timeZone: string): string {
  const [d, m, y] = formatDateInZone(iso, timeZone).split('/');
  return `${y}-${m}-${d}`;
}
