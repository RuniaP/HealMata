import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { toAuthErrorMessage } from '../features/auth/utils/authErrorMapper';

type State<T> = { status: 'loading' | 'ready' | 'error'; data: T | null; error: string | null };

/**
 * Tải dữ liệu mỗi khi màn hình được focus (quay lại từ màn khác thì dữ liệu tự làm mới).
 * `loader` phải được bọc useCallback. Phản hồi cũ (đã có lần tải mới hơn) bị bỏ.
 */
export function useFocusResource<T>(
  loader: () => Promise<T>,
  options: { enabled?: boolean; mapError?: (e: unknown) => string } = {},
) {
  const { enabled = true, mapError = (e: unknown) => toAuthErrorMessage(e) } = options;
  const [state, setState] = useState<State<T>>({ status: 'loading', data: null, error: null });
  const ticket = useRef(0);
  const lastLoader = useRef(loader);

  /** Tải lại và trả về dữ liệu mới (null nếu lỗi hoặc đã có lần tải mới hơn). */
  const reload = useCallback(async (): Promise<T | null> => {
    const mine = ++ticket.current;
    // Loader đổi (ví dụ đổi hồ sơ): bỏ dữ liệu của hồ sơ cũ để không hiện nhầm.
    const changed = lastLoader.current !== loader;
    lastLoader.current = loader;
    setState((s) => ({ status: 'loading', data: changed ? null : s.data, error: null }));
    try {
      const data = await loader();
      if (mine !== ticket.current) return null;
      setState({ status: 'ready', data, error: null });
      return data;
    } catch (e) {
      if (mine === ticket.current) setState((s) => ({ status: 'error', data: s.data, error: mapError(e) }));
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loader]);

  useFocusEffect(
    useCallback(() => {
      if (enabled) void reload();
    }, [enabled, reload]),
  );

  return { ...state, reload };
}
