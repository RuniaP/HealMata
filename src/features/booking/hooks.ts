import { useEffect, useState } from 'react';

/** Thời điểm hiện tại, cập nhật theo chu kỳ (đếm ngược giữ chỗ). Dừng khi `active` là false. */
export function useNow(active = true, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [active, intervalMs]);
  return now;
}
