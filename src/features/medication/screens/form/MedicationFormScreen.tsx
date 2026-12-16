import React, { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { useActiveProfile } from '../../../auth';
import { GROUP_BACKEND } from '../../../auth/utils/demoConfig';
import { medicationService } from '../../services';
import type { MedicationDraft } from '../../types';
import {
  REPEAT_OPTIONS,
  WEEKDAY_OPTIONS,
  emptyDraft,
  scheduleToDraft,
  toScheduleErrorMessage,
  validateEndDate,
  validateInstruction,
  validateMedicationName,
  validateStartDate,
  validateTime,
  validateWeekdays,
} from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'MedicationForm'>;
const FIELDS = ['name', 'instruction', 'time', 'startDate', 'endDate', 'weekdays'] as const;

/** Tạo/sửa lịch thuốc (prototype HM-SCR-11). Có scheduleId thì là sửa lịch. */
export function MedicationFormScreen({ navigation, route }: Props) {
  const { scheduleId } = route.params;
  const isEdit = !!scheduleId;
  const profileId = useActiveProfile()?.profileId ?? null;
  const [draft, setDraft] = useState<MedicationDraft>(emptyDraft);
  const [version, setVersion] = useState<number | undefined>();
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);

  useEffect(() => {
    if (!isEdit || !profileId) return;
    let cancelled = false;
    medicationService
      .getSchedule(profileId, scheduleId as string)
      .then((s) => {
        if (cancelled) return;
        setDraft(scheduleToDraft(s));
        setVersion(s.version);
      })
      .catch((e) => !cancelled && setLoadError(toScheduleErrorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [isEdit, profileId, scheduleId]);

  const set = <K extends keyof MedicationDraft>(key: K, value: MedicationDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const field = (key: (typeof FIELDS)[number], setter: (v: string) => void) => form.field(key, setter);

  const onSubmit = () => {
    const valid = form.applyErrors({
      name: validateMedicationName(draft.name),
      instruction: validateInstruction(draft.instruction),
      time: validateTime(draft.time),
      startDate: validateStartDate(draft.startDate),
      endDate: validateEndDate(draft.startDate, draft.endDate),
      weekdays: validateWeekdays(draft),
    });
    if (!valid) return;
    navigation.navigate('MedicationReview', { mode: isEdit ? 'edit' : 'create', scheduleId, version, draft });
  };

  return (
    <ScreenContainer tab="Medication" title={isEdit ? 'Sửa lịch thuốc' : 'Tạo lịch thuốc'} onBack={() => navigation.goBack()}>
      <Card>
        {loading ? <ActivityIndicator color={colors.primary} /> : null}
        <AuthErrorState message={loadError} />
        <NoteText>Nhập thông tin bạn đang sử dụng. Lịch trong app giúp bạn theo dõi.</NoteText>
        <AuthInput label="Tên thuốc" value={draft.name} {...field('name', (v) => set('name', v))} editable={!loading} />
        <AuthInput
          label="Hướng dẫn bạn muốn ghi lại"
          value={draft.instruction}
          {...field('instruction', (v) => set('instruction', v))}
          multiline
          editable={!loading}
        />
        <ChoiceChips label="Kiểu lặp" options={REPEAT_OPTIONS} value={draft.repeat} onChange={(v) => { set('repeat', v); if (GROUP_BACKEND && v === 'WEEKLY') set('weekdays', [1, 2, 3, 4, 5]); }} disabled={loading} />
        {draft.repeat === 'WEEKLY' && GROUP_BACKEND ? (
          <NoteText>Backend nhóm: lịch ngày trong tuần cố định từ thứ Hai đến thứ Sáu.</NoteText>
        ) : draft.repeat === 'WEEKLY' ? (
          <ChoiceChips
            label="Chọn ngày trong tuần"
            options={WEEKDAY_OPTIONS}
            values={draft.weekdays}
            onChange={(n) => {
              set('weekdays', draft.weekdays.includes(n) ? draft.weekdays.filter((d) => d !== n) : [...draft.weekdays, n]);
              form.clearError('weekdays');
            }}
            error={form.errors.weekdays}
          />
        ) : null}
        <AuthInput label="Giờ nhắc (HH:mm)" value={draft.time} {...field('time', (v) => set('time', v))} keyboardType="numbers-and-punctuation" maxLength={5} editable={!loading} />
        <AuthInput label="Ngày bắt đầu (YYYY-MM-DD)" value={draft.startDate} {...field('startDate', (v) => set('startDate', v))} keyboardType="numbers-and-punctuation" maxLength={10} editable={!loading} />
        <AuthInput label="Ngày kết thúc (tùy chọn)" value={draft.endDate} {...field('endDate', (v) => set('endDate', v))} keyboardType="numbers-and-punctuation" maxLength={10} editable={!loading} />
        <PrimaryButton title="Xem lại lịch" onPress={onSubmit} disabled={loading || !!loadError} />
      </Card>
    </ScreenContainer>
  );
}
