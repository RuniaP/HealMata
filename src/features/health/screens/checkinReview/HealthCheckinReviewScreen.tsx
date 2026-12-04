import React, { useEffect, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, HelpHeaderButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { validateTime } from '../../../medication/utils/medicationValidators';
import { ProfileSwitchBar } from '../../../profile';
import { CheckinPendingCard, CheckinQueuedCard, CheckinSavedCard } from '../../components';
import { useCheckinSave, useCheckinSession } from '../../hooks';
import { answerSummaryRows } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthCheckinReview'>;
const FIELDS = ['time'] as const;

/** Xem lại câu trả lời (prototype HM-SCR-15 ai-review): xác nhận thời điểm rồi lưu; chưa rõ kết quả thì kiểm tra lại. */
export function HealthCheckinReviewScreen({ navigation }: Props) {
  const session = useCheckinSession();
  const { save, saving, error } = useCheckinSave();
  const form = useAuthForm(FIELDS);
  const draft = session.draft;
  const [time, setTime] = useState(draft?.time ?? '');

  useEffect(() => {
    if (!draft) session.start();
  }, [draft, session]);

  if (!draft) return null;
  const toHistory = () => navigation.navigate('MainTabs', { screen: 'Health' });
  const shell = (children: React.ReactNode) => (
    <ScreenContainer tab="Health" title="Xem lại câu trả lời" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />
      {children}
    </ScreenContainer>
  );

  if (draft.status === 'saved') return shell(<CheckinSavedCard onNew={() => { session.restart(); navigation.navigate('HealthCheckin'); }} onHistory={toHistory} />);
  if (draft.status === 'queued') return shell(<CheckinQueuedCard onSync={() => navigation.navigate('Sync')} onNew={() => { session.restart(); navigation.navigate('HealthCheckin'); }} />);
  if (draft.status === 'pending')
    return shell(<CheckinPendingCard onCheck={() => void save()} onNew={() => { session.restart(); navigation.navigate('HealthCheckin'); }} checking={saving} error={error} />);

  const onSave = () => {
    if (!form.applyErrors({ time: validateTime(time) })) return;
    session.patch({ time: time.trim() });
    // patch là đồng bộ trong store nên bản nháp đã có giờ mới khi lưu
    void save();
  };

  return shell(
    <Card>
      <NoteText>Chỉ lưu sau khi bạn xác nhận. Đáp án được giữ theo mã, không phụ thuộc ngôn ngữ.</NoteText>
      <SummaryList rows={answerSummaryRows(draft.answers)} />
      <AuthInput label="Thời điểm ghi nhận (HH:mm)" value={time} {...form.field('time', setTime)} keyboardType="numbers-and-punctuation" maxLength={5} editable={!saving} />
      <AuthErrorState message={error} />
      <PrimaryButton title="Xác nhận lưu câu trả lời" onPress={onSave} loading={saving} />
      <PrimaryButton
        title="Chỉnh lại câu trả lời"
        variant="secondary"
        disabled={saving}
        onPress={() => {
          session.patch({ index: 0 });
          navigation.goBack();
        }}
      />
    </Card>,
  );
}
