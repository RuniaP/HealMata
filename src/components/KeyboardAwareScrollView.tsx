import React, { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { spacing } from '../theme';
import { fieldScrollOffset, keyboardOverlap } from '../utils/keyboardLayout';

const FocusContext = createContext<React.Dispatch<React.SetStateAction<View | null>> | null>(null);

/** Đăng ký khung ô nhập với vùng cuộn gần nhất, giữ nguyên ref của TextInput. */
export function useKeyboardField(focused: boolean) {
  const box = useRef<View>(null);
  const setField = useContext(FocusContext);

  useLayoutEffect(() => {
    const field = box.current;
    if (!focused || !field || !setField) return;
    setField(field);
    return () => setField((current) => (current === field ? null : current));
  }, [focused, setField]);

  return box;
}

type Props = Pick<ScrollViewProps, 'children' | 'contentContainerStyle' | 'style'>;

export function KeyboardAwareScrollView({ children, contentContainerStyle, style }: Props) {
  const frame = useRef<View>(null);
  const scroll = useRef<ScrollView>(null);
  const [field, setField] = useState<View | null>(null);
  const [inset, setInset] = useState(0);

  const update = useCallback(() => {
    const viewport = scroll.current?.getNativeScrollRef();
    if (!field || !frame.current || !viewport) {
      setInset(0);
      return;
    }

    const bounds = frame.current.getBoundingClientRect();
    const keyboard = Keyboard.metrics();
    let top = keyboard?.screenY ?? bounds.bottom;
    if (keyboard && Platform.OS === 'android') {
      // Một số cửa sổ tràn viền vẫn báo screenY ở đáy màn hình.
      top = Math.min(top, Dimensions.get('screen').height - keyboard.height);
    }
    const overlap = keyboardOverlap(bounds, top);
    setInset(overlap);

    // Android có thể đổi kích thước cửa sổ sau sự kiện bàn phím.
    // Đợi onLayout nếu vùng cuộn vẫn đang dùng khoảng bù cũ.
    const rect = viewport.getBoundingClientRect();
    if (!rect.height || Math.abs(rect.bottom - (bounds.bottom - overlap)) > 1) return;
    const box = field.getBoundingClientRect();
    if (!box.height) return;
    const offset = viewport.scrollTop;
    const y = fieldScrollOffset(offset, rect, box, spacing.md);
    if (Math.abs(y - offset) > 0.5) scroll.current?.scrollTo({ y, animated: true });
  }, [field]);

  useLayoutEffect(() => {
    update();
    if (!field) return;
    const show = Keyboard.addListener('keyboardDidShow', update);
    const hide = Keyboard.addListener('keyboardDidHide', update);
    return () => {
      show.remove();
      hide.remove();
    };
  }, [field, update]);

  return (
    <FocusContext.Provider value={setField}>
      <View ref={frame} collapsable={false} style={[styles.frame, style]} onLayout={update}>
        <ScrollView
          ref={scroll}
          style={{ marginBottom: inset }}
          onLayout={update}
          onContentSizeChange={update}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={contentContainerStyle}
        >
          {children}
        </ScrollView>
      </View>
    </FocusContext.Provider>
  );
}

const styles = StyleSheet.create({ frame: { flex: 1 } });
