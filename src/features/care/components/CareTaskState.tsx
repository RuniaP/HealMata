import { useTranslation } from '../../../i18n/language';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Card, PrimaryButton } from '../../../components';
import { colors, spacing, typography } from '../../../theme';
import type { CareTaskDto } from '../types';

type Props = { status: 'loading' | 'ready' | 'error'; task: CareTaskDto | null; error: string | null; onRetry: () => void };

/** Đang tải hoặc lỗi khi chưa có việc. */
export function CareTaskState({ status, task, error, onRetry }: Props) {
  const tr = useTranslation();
  if (task) return null;
  if (status === 'error') {
    return (
      <Card>
        <Text style={styles.error}>{tr(error)}</Text>
        <PrimaryButton title="Thử lại" variant="secondary" onPress={onRetry} />
      </Card>
    );
  }
  return <ActivityIndicator color={colors.primary} />;
}

const styles = StyleSheet.create({
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
