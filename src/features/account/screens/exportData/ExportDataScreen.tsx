import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { formatDateInZone, formatTimeInZone } from '../../../../utils/dateTime';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { useAuthForm } from '../../../auth/hooks';
import { AccessDeniedCard } from '../../../family/components';
import { useSyncStore } from '../../../sync/stores/syncStore';
import { defaultExportRange, useExportStore } from '../../stores';
import { EXPORT_TYPE_OPTIONS, exportTypeLabel, type ExportType } from '../../types';
import { validateExportRange } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'ExportData'>;
const FIELDS = ['from', 'to'] as const;

/** Xuất dữ liệu gốc (prototype HM-SCR-22): chọn phạm vi, xem lại, rồi tạo tệp. */
export function ExportDataScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const pending = useSyncStore((s) => s.ops.length);
  const start = useExportStore((s) => s.start);
  const [type, setType] = useState<ExportType>('ALL');
  const [range, setRange] = useState(defaultExportRange);
  const [reviewing, setReviewing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [cutoff] = useState(() => new Date());
  const form = useAuthForm(FIELDS);
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';

  // Hồ sơ được chia sẻ: chỉ chủ hồ sơ xuất được dữ liệu gốc.
  if (access.isShared) {
    return (
      <ScreenContainer tab="Account" title="Xuất dữ liệu gốc" onBack={() => navigation.goBack()}>
        <Card>
          <NoteText>{tr('Chỉ chủ hồ sơ xuất được dữ liệu gốc. Hãy chuyển về hồ sơ của bạn để xuất dữ liệu.')}</NoteText>
          <PrimaryButton title="Chọn hồ sơ khác" variant="secondary" onPress={() => navigation.navigate('ProfileSelect')} />
        </Card>
      </ScreenContainer>
    );
  }
  if (!access.active) {
    return (
      <ScreenContainer tab="Account" title="Xuất dữ liệu gốc" onBack={() => navigation.goBack()}>
        <AccessDeniedCard />
      </ScreenContainer>
    );
  }

  const onReview = () => {
    const errors = validateExportRange(range.from, range.to);
    if (!form.applyErrors({ from: errors?.from ?? null, to: errors?.to ?? null })) return;
    setReviewing(true); // popup HM-POP-14
  };

  const onConfirm = async () => {
    setCreating(true);
    const job = await start({ type, from: range.from.trim(), to: range.to.trim() });
    setCreating(false);
    setReviewing(false);
    if (job) navigation.navigate('ExportStatus');
  };

  return (
    <ScreenContainer tab="Account" title="Xuất dữ liệu gốc" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Chọn phạm vi xuất')}</Text>
        <ChoiceChips label="Loại dữ liệu" options={EXPORT_TYPE_OPTIONS} value={type} onChange={setType} />
        <AuthInput label="Từ ngày (YYYY-MM-DD)" value={range.from} {...form.field('from', (v) => setRange((r) => ({ ...r, from: v })))} maxLength={10} keyboardType="numbers-and-punctuation" />
        <AuthInput label="Đến ngày (YYYY-MM-DD)" value={range.to} {...form.field('to', (v) => setRange((r) => ({ ...r, to: v })))} maxLength={10} keyboardType="numbers-and-punctuation" />
        <Text style={styles.format}>{tr('Định dạng: JSON')}</Text>
        <PrimaryButton title="Xem lại xuất dữ liệu" onPress={onReview} />
        <NoteText>
          {tr('Phần chỉ lưu trên máy, chưa đồng bộ sẽ chưa có trong tệp xuất.')}
          {tr(pending > 0 ? ` Hiện có ${pending} thao tác đang chờ đồng bộ.` : '')}
        </NoteText>
      </Card>

      <ConfirmDialog
        visible={reviewing}
        title="Tạo tệp dữ liệu?"
        message={`Chủ dữ liệu: ${profile?.displayName ?? ''}\nPhạm vi: ${tr(exportTypeLabel(type))}\nKhoảng ngày: ${range.from.trim()} → ${range.to.trim()}\nĐịnh dạng: JSON\nMốc dữ liệu: ${formatDateInZone(cutoff.toISOString(), tz)} · ${formatTimeInZone(cutoff.toISOString(), tz)}\n\nBản tải ra ngoài app do bạn quản lý.`}
        onRequestClose={() => setReviewing(false)}
        actions={[
          { title: 'Xác nhận tạo tệp', variant: 'primary', loading: creating, onPress: onConfirm },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setReviewing(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  format: { ...typography.lead, color: colors.textSecondary, marginBottom: spacing.sm },
});
