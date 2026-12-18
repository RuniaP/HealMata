import { useTranslation } from '../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '../theme';

// A name, medication or instruction can be identical to a UI label.
const personalValues = new Set([
  'Người chia sẻ', 'Người nhận', 'Người nhận mới', 'Hướng dẫn', 'Hồ sơ', 'Người ghi',
  'Tài khoản đã nhận', 'Tên hiển thị', 'Dữ liệu của', 'Thuốc', 'Email', 'Tác giả', 'Bác sĩ',
  'Người được tư vấn', 'Người đặt / trả tiền', 'Tài khoản nhận gói', 'Người được chăm sóc',
  'Người được mời', 'Người thao tác', 'Người mời', 'Người gửi', 'Tham chiếu', 'Hồ sơ hoạt động',
]);

type Props = { rows: [label: string, value: string][] };

/** Danh sách "nhãn : giá trị" (tóm tắt lịch, chi tiết lần dùng...). */
export function SummaryList({ rows }: Props) {
  const tr = useTranslation();
  return (
    <View>
      {rows.map(([label, value], i) => (
        <View key={label} style={[styles.row, i < rows.length - 1 && styles.divider]}>
          <Text style={styles.label}>{tr(label)}</Text>
          <Text style={styles.value}>{personalValues.has(label) ? value : tr(value)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.smMd - 2 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  // Nhãn dài (câu hỏi) tự xuống dòng, tối đa 60% bề rộng để giá trị luôn đủ chỗ hiển thị.
  label: { ...typography.label, color: colors.textSecondary, flexShrink: 1, maxWidth: '60%' },
  value: { ...typography.label, color: colors.textPrimary, flex: 1, minWidth: '32%', textAlign: 'right' },
});
