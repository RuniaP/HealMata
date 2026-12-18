import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, CheckboxRow, Card, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useCurrentUser } from '../../../auth';
import { carePreferenceService, validateQuietFrom } from '../../services/carePreferenceService';
import type { CareReminderPreference } from '../../types';
import { DEFAULT_CARE_REMINDERS } from '../../utils/careMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'CareReminders'>;

/** Nhắc phối hợp (prototype HM-SCR-48): loại thông báo về việc chăm sóc và giờ yên tĩnh. */
export function CareRemindersScreen({ navigation }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const accountId = user?.accountId ?? null;
  const [pref, setPref] = useState<CareReminderPreference>({ ...DEFAULT_CARE_REMINDERS });
  const [quietError, setQuietError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setSaved(false);
      if (accountId) void carePreferenceService.load(accountId).then(setPref);
    }, [accountId]),
  );

  const set = <K extends keyof CareReminderPreference>(k: K, v: CareReminderPreference[K]) => {
    setSaved(false);
    setPref((p) => ({ ...p, [k]: v }));
  };

  const onSave = async () => {
    const e = validateQuietFrom(pref.quietFrom);
    setQuietError(e);
    if (e || !accountId) return;
    try {
      await carePreferenceService.save(accountId, pref);
      setSaved(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Nhắc phối hợp" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Loại thông báo')}</Text>
        <CheckboxRow label="Lời mời nhận việc" checked={pref.invite} onChange={(v) => set('invite', v)} />
        <CheckboxRow label="Việc sắp đến hạn" checked={pref.due} onChange={(v) => set('due', v)} />
        <CheckboxRow label="Yêu cầu bàn giao" checked={pref.handoff} onChange={(v) => set('handoff', v)} />
        <AuthInput label="Giờ yên tĩnh từ (HH:mm)" value={pref.quietFrom} onChangeText={(v) => set('quietFrom', v)} error={quietError} maxLength={5} keyboardType="numbers-and-punctuation" />
        <PrimaryButton title="Lưu tùy chọn" onPress={() => void onSave()} />
        {saved ? <NoteText>{tr('Đã lưu riêng tùy chọn nhắc phối hợp.')}</NoteText> : null}
        {failed ? <NoteText>{tr('Chưa lưu được tùy chọn. Hãy thử lại.')}</NoteText> : null}
      </Card>
      <NoteText>{tr('Tùy chọn này không tự thay đổi nhắc thuốc. Thông báo phối hợp được gửi từ máy chủ khi backend hỗ trợ; hiện app chỉ lưu lựa chọn của bạn.')}</NoteText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
