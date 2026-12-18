import { useLanguage, useTranslation } from '../i18n/language';
import { LanguageButton } from './LanguageButton';
import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { colors, radius, sizes, spacing, typography } from '../theme';

type Props = {
  label: string;
  mode: 'time' | 'date';
  /** Giờ "HH:mm" hoặc ngày "YYYY-MM-DD" (rỗng nếu chưa chọn). */
  value: string;
  onChange: (next: string) => void;
  /** Cho phép xóa giá trị (ngày kết thúc tùy chọn). */
  clearable?: boolean;
  error?: string | null;
  disabled?: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');

function parse(mode: 'time' | 'date', value: string): Date {
  const now = new Date();
  if (mode === 'time') {
    const m = /^(\d{1,2}):(\d{2})$/.exec(value);
    if (m) now.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return now;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : now;
}

const format = (mode: 'time' | 'date', d: Date) => (mode === 'time' ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
const show = (mode: 'time' | 'date', value: string) => (!value ? '' : mode === 'date' ? value.split('-').reverse().join('/') : value);

/** Ô chọn giờ/ngày bằng bộ chọn của hệ thống, có icon đồng hồ/lịch. */
export function DateTimeField({ label, mode, value, onChange, clearable, error, disabled }: Props) {
  const tr = useTranslation();
  const locale = useLanguage((s) => s.language);
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState(new Date());

  const open = () => {
    const current = parse(mode, value);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode,
        is24Hour: true,
        onChange: (e: DateTimePickerEvent, d?: Date) => {
          if (e.type === 'set' && d) onChange(format(mode, d));
        },
      });
      return;
    }
    setDraft(current);
    setIosOpen(true);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{tr(label)}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={tr(label)} disabled={disabled} onPress={open} style={[styles.field, !!error && styles.fieldError, disabled && styles.disabled]}>
        <Text style={[styles.value, !value && styles.placeholder]}>{show(mode, value) || (mode === 'date' ? 'dd/mm/yyyy' : 'hh:mm')}</Text>
        {clearable && value ? (
          <Pressable accessibilityLabel={tr('Xóa')} hitSlop={8} onPress={() => onChange('')}>
            <Ionicons name="close-circle" size={sizes.icon.md} color={colors.textSecondary} />
          </Pressable>
        ) : null}
        <Ionicons name={mode === 'time' ? 'time-outline' : 'calendar-outline'} size={sizes.icon.md} color={colors.textPrimary} />
      </Pressable>
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
      {Platform.OS === 'ios' ? (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <Pressable style={styles.backdrop} onPress={() => setIosOpen(false)}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <View style={{ alignSelf: 'flex-end' }}><LanguageButton /></View>
              <DateTimePicker locale={locale} value={draft} mode={mode} display="spinner" is24Hour onChange={(_e, d) => d && setDraft(d)} />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(format(mode, draft));
                  setIosOpen(false);
                }}
                style={styles.done}
              >
                <Text style={styles.doneText}>Xong</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textLabel, marginBottom: spacing.sm - 1 },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: sizes.input.height, paddingHorizontal: spacing.smMd, borderRadius: radius.input, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  fieldError: { borderColor: colors.error },
  value: { flex: 1, ...typography.body, color: colors.textPrimary },
  placeholder: { color: colors.textDisabled },
  disabled: { opacity: 0.48 },
  error: { ...typography.fieldError, color: colors.error, marginTop: spacing.xs },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.md, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, backgroundColor: colors.surface },
  done: { minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button, backgroundColor: colors.primary },
  doneText: { ...typography.button, color: colors.onPrimary },
});
