import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, CheckboxRow, Card, ChoiceChips, GradientButton, NoteText, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { todayDateString } from '../../../../utils/dateTime';
import { useActiveProfile } from '../../../auth';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { useReportStore } from '../../stores';
import { DEFAULT_PERIOD, REPORT_PERIODS, rangeFor, validateReportRange } from '../../utils/reportPeriods';
import { R, periodLabel } from '../../utils/reportText';

type Props = NativeStackScreenProps<AppStackParamList, 'ReportPrepare'>;
const FIELDS = ['from', 'to', 'health'] as const;

/** Tạo báo cáo (prototype HM-SCR-34): chọn kỳ, khoảng ngày và dữ liệu đưa vào. */
export function ReportPrepareScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const { create, busy, error } = useReportStore();
  const today = todayDateString();
  const initialDays = (REPORT_PERIODS as readonly number[]).includes(route.params?.days ?? -1) ? (route.params?.days as number) : DEFAULT_PERIOD;
  const [days, setDays] = useState<number>(initialDays);
  const [range, setRange] = useState(() => rangeFor(initialDays, today));
  const [health, setHealth] = useState(true);
  const [medicines, setMedicines] = useState(false);
  const form = useAuthForm(FIELDS);

  const onPeriod = (v: string) => {
    const d = Number(v);
    setDays(d);
    setRange(rangeFor(d, today));
  };

  const onSubmit = async () => {
    if (!profile || busy) return;
    const errors = validateReportRange(days, range.from, range.to, today);
    const ok = form.applyErrors({ from: errors?.from ?? null, to: errors?.to ?? errors?.period ?? null, health: health ? null : R.healthRequired });
    if (!ok) return;
    const report = await create({ profileId: profile.profileId, ownerName: profile.displayName, timezone: profile.timezone, scope: { days, from: range.from.trim(), to: range.to.trim(), medicines } });
    if (report) navigation.replace('ReportList');
  };

  return (
    <ScreenContainer tab="Health" title="Tạo báo cáo" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Chọn kỳ và dữ liệu')}</Text>
        <ChoiceChips label="Kỳ báo cáo" options={REPORT_PERIODS.map((d) => ({ value: String(d), label: periodLabel(d) }))} value={String(days)} onChange={onPeriod} />
        <AuthInput label="Từ ngày (YYYY-MM-DD)" value={range.from} {...form.field('from', (v) => setRange((r) => ({ ...r, from: v })))} maxLength={10} keyboardType="numbers-and-punctuation" />
        <AuthInput label="Đến ngày (YYYY-MM-DD)" value={range.to} {...form.field('to', (v) => setRange((r) => ({ ...r, to: v })))} maxLength={10} keyboardType="numbers-and-punctuation" />
        <CheckboxRow label="Dữ liệu sức khỏe và hỏi đáp" checked={health} onChange={(v) => { setHealth(v); form.clearError('health'); }} />
        {form.errors.health ? <Text style={styles.error}>{tr(form.errors.health)}</Text> : null}
        <CheckboxRow label="Thêm lịch thuốc và ghi nhận tự báo" checked={medicines} onChange={setMedicines} />
        <NoteText>{tr(R.snapshotNote)}</NoteText>
        <AuthErrorState message={error} />
        <GradientButton title={busy ? 'Đang tạo...' : 'Tạo báo cáo'} onPress={() => void onSubmit()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
