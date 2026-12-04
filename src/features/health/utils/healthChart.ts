import { addDays, dateInZone } from '../../../utils/dateTime';
import type { HealthMetric, HealthRecordDto } from '../types';

export type ChartDay = { date: string; label: string; values: number[] | null; text: string };

const parseValues = (metric: HealthMetric, value: string): number[] | null => {
  if (metric === 'BLOOD_PRESSURE') {
    const m = /^(\d+)\s*\/\s*(\d+)$/.exec(value.trim());
    return m ? [Number(m[1]), Number(m[2])] : null;
  }
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? [n] : null;
};

/**
 * Dữ liệu biểu đồ theo ngày (mặc định 7 ngày kết thúc ở endDate). Mỗi ngày lấy số đo MỚI NHẤT của chỉ số đó.
 * Ngày không có dữ liệu giữ nguyên là khoảng trống (values = null), không nội suy.
 */
export function buildWeekSeries(records: HealthRecordDto[], metric: HealthMetric, endDate: string, tz: string, days = 7): ChartDay[] {
  const out: ChartDay[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(endDate, -i);
    const found = records
      .filter((r) => r.kind === 'MEASUREMENT' && r.metric === metric && dateInZone(r.measured_at, tz) === date)
      .sort((a, b) => b.measured_at.localeCompare(a.measured_at))[0];
    const values = found ? parseValues(metric, found.value) : null;
    out.push({ date, label: `${date.slice(8, 10)}/${date.slice(5, 7)}`, values, text: values && found ? found.value.replace(/\s/g, '') : '' });
  }
  return out;
}

export const countObservations = (series: ChartDay[]) => series.filter((d) => d.values).length;
export const countGapDays = (series: ChartDay[]) => series.filter((d) => !d.values).length;
