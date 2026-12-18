import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { CareTaskState } from '../../components';
import { useCareTask } from '../../hooks';
import { careService } from '../../services/careService';
import { can } from '../../utils/careMeta';
import { toCareErrorMessage } from '../../utils/careErrors';
import { validateCareNote, validateHandoffRecipient } from '../../utils/careValidators';

type Props = NativeStackScreenProps<AppStackParamList, 'CareHandoff'>;

export function CareHandoffScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { taskId } = route.params;
  const { task, status, error, reload, busy, actionError, setActionError, run, profileId } = useCareTask(taskId);
  const loader = useCallback(() => careService.listCandidates(profileId as string), [profileId]);
  const candidatesRes = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toCareErrorMessage(e) });
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);

  // Chỉ những người khác người hiện hành (người hiện hành không bàn giao cho chính mình).
  const candidates = (candidatesRes.data?.items ?? []).filter((c) => c.id !== task?.assignee?.id && c.name !== task?.assignee?.name);
  const chosen = recipient || candidates[0]?.id || '';
  const recipientName = candidates.find((c) => c.id === chosen)?.name ?? '';

  const onReview = () => {
    const e = validateHandoffRecipient(chosen, candidates) ?? validateCareNote(note);
    setFieldError(e);
    if (!e) setReviewing(true); // popup HM-POP-17
  };
  const onSend = async () => {
    setActionError(null);
    const ok = await run('handoff', (t, key) => careService.requestHandoff(profileId as string, t.task_id, { expected_version: t.version, recipient_id: chosen, note: note.trim() }, key));
    setReviewing(false);
    if (ok) navigation.replace('CareWorkDetail', { taskId });
  };

  return (
    <ScreenContainer tab="Today" title="Bàn giao việc" onBack={() => navigation.goBack()}>
      <CareTaskState status={status} task={task} error={error} onRetry={() => void reload()} />
      {task && !can(task, 'REQUEST_HANDOFF') ? (
        <Card>
          <NoteText>{tr('Chỉ người hiện hành của việc đã nhận, còn đủ quyền và chưa có yêu cầu bàn giao đang chờ, mới gửi được yêu cầu bàn giao.')}</NoteText>
          <PrimaryButton title="Về việc chăm sóc" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
      {task && can(task, 'REQUEST_HANDOFF') ? (
        <Card>
          <Text style={styles.heading}>{tr('Người mới cần chấp nhận')}</Text>
          <NoteText>{tr('Trong lúc chờ, người hiện hành vẫn giữ trách nhiệm nếu còn đủ điều kiện.')}</NoteText>
          {candidates.length > 0 ? (
            <>
              <ChoiceChips label="Mời người nhận mới" personalLabels options={candidates.map((c) => ({ value: c.id, label: c.name }))} value={chosen} onChange={setRecipient} />
              <AuthInput label="Ghi chú bàn giao" value={note} onChangeText={setNote} placeholder="Nhờ chị tiếp tục hỗ trợ cuộc gọi ngày mai." multiline />
              {fieldError ? <Text style={styles.error}>{tr(fieldError)}</Text> : null}
              <AuthErrorState message={actionError} />
              <PrimaryButton title="Xem lại bàn giao" onPress={onReview} />
            </>
          ) : (
            <NoteText>{tr('Chưa có người khác đủ quyền nhận bàn giao.')}</NoteText>
          )}
          <PrimaryButton title="Về việc chăm sóc" variant="ghost" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}

      <ConfirmDialog
        visible={reviewing}
        title="Gửi yêu cầu bàn giao?"
        message={task ? `Việc: ${task.title}\nNgười hiện hành: ${task.assignee?.name ?? ''}\nNgười được mời mới: ${recipientName}\n\nGửi yêu cầu chưa chuyển người hiện hành.` : undefined}
        onRequestClose={() => setReviewing(false)}
        actions={[
          { title: 'Gửi yêu cầu', variant: 'primary', loading: busy, onPress: onSend },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setReviewing(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
