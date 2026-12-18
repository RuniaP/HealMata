import React, { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectLanguage, useLanguage } from '../i18n/language';
import { colors, radius, shadows, spacing, typography } from '../theme';

const options = [
  { code: 'vi', name: 'Tiếng Việt' },
  { code: 'en', name: 'English' },
] as const;

export function LanguageButton() {
  const language = useLanguage((state) => state.language);
  const anchor = useRef<View>(null);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const close = () => setPosition(null);
  const label = language === 'vi' ? 'Chọn ngôn ngữ' : 'Choose language';

  function open() {
    anchor.current?.measureInWindow((x, y, width, height) => {
      const below = y + height + spacing.xs;
      const top = below + 124 <= window.height - insets.bottom ? below : y - 124;
      setPosition({ top: Math.max(insets.top, top), right: Math.max(spacing.sm, window.width - x - width) });
    });
  }

  return (
    <>
      <Pressable ref={anchor} accessibilityRole="button" accessibilityLabel={label}
        accessibilityValue={{ text: language === 'vi' ? 'Tiếng Việt' : 'English' }}
        accessibilityState={{ expanded: !!position }} style={styles.button} onPress={open}>
        <Ionicons name="globe-outline" size={17} color={colors.primary} />
        <Text style={styles.code}>{language.toUpperCase()}</Text>
        <Ionicons name="chevron-down" size={12} color={colors.primaryDark} />
      </Pressable>
      {position && (
        <Modal transparent statusBarTranslucent animationType="fade" onRequestClose={close}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
          <View style={[styles.menu, position]} accessibilityRole="radiogroup" accessibilityLabel={label}
            onAccessibilityEscape={close}>
            {options.map(({ code, name }) => {
              const selected = code === language;
              return (
                <Pressable key={code} accessibilityRole="radio" accessibilityLabel={name}
                  accessibilityState={{ checked: selected }} style={[styles.option, selected && styles.selected]}
                  onPress={() => { close(); void selectLanguage(code); }}>
                  <Text style={[styles.name, selected && styles.active]}>{name}</Text>
                  <Text style={styles.code}>{code.toUpperCase()}</Text>
                </Pressable>
              );
            })}
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.sm, minHeight: 44, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, borderRadius: radius.md },
  code: { ...typography.caption, color: colors.primaryDark },
  menu: { position: 'absolute', minWidth: 185, padding: spacing.sm, borderRadius: radius.md,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...shadows.popup },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md,
    minHeight: 46, paddingHorizontal: spacing.smMd, borderRadius: radius.sm },
  selected: { backgroundColor: colors.mint },
  name: { ...typography.label, color: colors.textPrimary },
  active: { ...typography.subtitle, color: colors.primary },
});
