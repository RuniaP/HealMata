import { useTranslation } from '../../../../i18n/language';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { CareTaskState } from '../../components';
import { useCareTask } from '../../hooks';
import { careService } from '../../services/careService';
import { can } from '../../utils/careMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'CareHandoffRespond'>;

/** Phản hồi bàn giao (prototype HM-SCR-46): người được mời nhận bàn giao chấp nhận hoặc từ chối. */
export function CareHandoffRespondScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { taskId } = route.params;
  const { task, status, error, reload, busy, actionError, run, profileId } = useCareTask(taskId);
  const done = () => navigation.replace('CareWorkDetail', { taskId });
  const h = task?.handoff ?? null;

  return (
    <ScreenContainer tab="Today" title="Phản hồi bàn giao" onBack={() => navigation.goBack()}>
      <CareTaskState status={status} task={task} error={error} onRetry={() => void reload()} />
      {task ? (
        <Card>
          <Text style={styles.heading}>{task.title}</Text>
          <SummaryList rows={[['Người gửi', h?.sender.name ?? '—'], ['Người nhận mới', h?.recipient.name ?? '—'], ['Hiệu lực', 'Sau khi bạn chấp nhận']]} />
          <NoteText>{tr(h?.note || (h ? 'Lời mời bàn giao công việc chăm sóc.' : 'Chưa có yêu cầu bàn giao.'))}</NoteText>
          <AuthErrorState message={actionError} />
          <PrimaryButton title="Chấp nhận bàn giao" loading={busy} disabled={!can(task, 'ACCEPT_HANDOFF')} onPress={() => void run('acceptHandoff', (t, key) => careService.acceptHandoff(profileId as string, t.task_id, { expected_version: t.version }, key)).then((ok) => ok && done())} />
          <PrimaryButton title="Từ chối" variant="secondary" disabled={!can(task, 'DECLINE_HANDOFF') || busy} onPress={() => void run('declineHandoff', (t, key) => careService.declineHandoff(profileId as string, t.task_id, { expected_version: t.version }, key)).then((ok) => ok && done())} />
          {!can(task, 'ACCEPT_HANDOFF') ? <NoteText>{tr('Cần có yêu cầu bàn giao còn hiệu lực và đúng tài khoản người nhận, còn đủ quyền.')}</NoteText> : null}
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
