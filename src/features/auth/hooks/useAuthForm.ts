import { createRef, RefObject, useCallback, useRef, useState } from 'react';
import type { TextInput } from 'react-native';

type Errors<K extends string> = Partial<Record<K, string | null>>;

/**
 * Prototype v1.2 (F11, R2-08): lỗi hiển thị bền vững cạnh trường, tự focus vào trường lỗi đầu tiên,
 * và tự biến mất khi người dùng nhập sửa. `fields` phải là mảng hằng khai báo ngoài component.
 */
export function useAuthForm<K extends string>(fields: readonly K[]) {
  const [errors, setErrors] = useState<Errors<K>>({});
  const refs = useRef(
    Object.fromEntries(fields.map((f) => [f, createRef<TextInput>()])) as Record<K, RefObject<TextInput>>,
  );

  const clearError = useCallback((key: K) => {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: null } : prev));
  }, []);

  /** Set lỗi và focus trường lỗi đầu tiên. Trả về true nếu form hợp lệ. */
  const applyErrors = useCallback(
    (next: Errors<K>) => {
      setErrors(next);
      const first = fields.find((f) => next[f]);
      if (first) refs.current[first].current?.focus();
      return !first;
    },
    [fields],
  );

  /** Props gắn vào AuthInput / PasswordInput. */
  const field = (key: K, setValue: (v: string) => void) => ({
    ref: refs.current[key],
    error: errors[key],
    onChangeText: (v: string) => {
      setValue(v);
      clearError(key);
    },
  });

  return { errors, field, applyErrors, clearError };
}
