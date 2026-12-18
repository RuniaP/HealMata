type Bounds = { top: number; bottom: number };

/** Android có thể đã thu nhỏ cửa sổ. Chỉ bù phần còn bị bàn phím che. */
export function keyboardOverlap(frame: Bounds, keyboardTop: number) {
  return Math.max(0, frame.bottom - Math.max(frame.top, keyboardTop));
}

/** Cuộn ít nhất có thể, kể cả khi kiểm tra biểu mẫu chuyển về ô lỗi phía trên. */
export function fieldScrollOffset(offset: number, viewport: Bounds, field: Bounds, gap: number) {
  const space = viewport.bottom - viewport.top - (field.bottom - field.top);
  // Nếu ô lớn hơn vùng hiển thị, giữ mép dưới ổn định khi đo lại.
  if (space < 0) return Math.max(0, offset + field.bottom - viewport.bottom);
  const margin = Math.min(gap, space / 2);
  const below = field.bottom + margin - viewport.bottom;
  const above = field.top - margin - viewport.top;
  return Math.max(0, offset + (below > 0 ? below : Math.min(0, above)));
}
