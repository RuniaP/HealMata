import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card, PrimaryButton, StatusPill } from '../../../components';
import { colors, spacing, typography } from '../../../theme';

type SavedProps = { onNew: () => void; onHistory: () => void };

/** Lượt này đã lưu: quay lại không tạo thêm bản ghi (prototype: healthReceipts). */
export function CheckinSavedCard({ onNew, onHistory }: SavedProps) {
  const tr = useTranslation();
  return (
    <Card>
      <Text style={styles.title}>{tr('Đã lưu')}</Text>
      <Text style={styles.text}>{tr('Lượt hỏi đáp này đã được lưu. Quay lại không tạo thêm một lượt ghi nhận.')}</Text>
      <PrimaryButton title="Bắt đầu lượt mới" onPress={onNew} />
      <PrimaryButton title="Lịch sử" variant="secondary" onPress={onHistory} />
    </Card>
  );
}

type QueuedProps = { onSync: () => void; onNew: () => void };

/** Lượt này đã lưu trên máy, chờ đồng bộ (prototype Flow 09: "Đã lưu trên máy · Chờ đồng bộ"). */
export function CheckinQueuedCard({ onSync, onNew }: QueuedProps) {
  const tr = useTranslation();
  return (
    <Card>
      <Text style={styles.title}>{tr('AI hỏi thăm sức khỏe')}</Text>
      <View style={styles.pill}>
        <StatusPill label="Đã lưu trên máy · Chờ đồng bộ" tone="warn" />
      </View>
      <Text style={styles.text}>{tr('Lượt này sẽ được gửi khi có kết nối. Quay lại không tạo thêm một lượt ghi nhận.')}</Text>
      <PrimaryButton title="Xem thao tác chờ gửi" onPress={onSync} />
      <PrimaryButton title="Bắt đầu lượt mới" variant="secondary" onPress={onNew} />
    </Card>
  );
}

type PendingProps = { onCheck: () => void; onNew: () => void; checking: boolean; error?: string | null };

/** Chưa rõ kết quả lưu: cho kiểm tra lại (gửi lại an toàn cùng khóa) hoặc bắt đầu lượt mới. */
export function CheckinPendingCard({ onCheck, onNew, checking, error }: PendingProps) {
  const tr = useTranslation();
  return (
    <Card>
      <Text style={styles.title}>{tr('AI hỏi thăm sức khỏe')}</Text>
      <View style={styles.pill}>
        <StatusPill label="Chưa rõ kết quả" tone="warn" />
      </View>
      <Text style={styles.text}>{tr('Chưa rõ lượt này đã được lưu chưa. Kiểm tra lại sẽ không tạo bản ghi trùng.')}</Text>
      {error ? <Text style={styles.error}>{tr(error)}</Text> : null}
      <PrimaryButton title="Kiểm tra kết quả" onPress={onCheck} loading={checking} />
      <PrimaryButton title="Bắt đầu lượt mới" variant="secondary" disabled={checking} onPress={onNew} />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  pill: { marginBottom: spacing.sm },
  text: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
