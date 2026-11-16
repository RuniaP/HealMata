import { useCallback, useEffect, useState } from 'react';

/** Đếm ngược theo giây (nút "Gửi lại mã" chỉ bật khi về 0, OTP-007). */
export function useCountdown(initialSeconds: number) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const restart = useCallback((next: number) => setSeconds(next), []);
  return { seconds, isRunning: seconds > 0, restart };
}
