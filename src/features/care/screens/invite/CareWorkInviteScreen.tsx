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
import { can, formatDue } from '../../utils/careMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'CareWorkInvite'>;

/** Lời mời nhận việc (prototype HM-SCR-43): người được mời nhận hoặc từ chối. */
export function CareWorkInviteScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { taskId } = route.params;
  const { task, status, error, reload, busy, actionError, run, profileId } = useCareTask(taskId);
  const back = () => navigation.replace('CareWorkDetail', { taskId });

  return (
    <ScreenContainer tab="Today" title="Lời mời nhận việc" onBack={() => navigation.goBack()}>
      <CareTaskState status={status} task={task} error={error} onRetry={() => void reload()} />
      {task ? (
        <Card>
          <Text style={styles.heading}>{task.title}</Text>
          {task.note ? <NoteText>{task.note}</NoteText> : null}
          <SummaryList rows={[['Người được chăm sóc', task.profile_name], ['Người mời', task.owner.name], ['Thời hạn', formatDue(task.due_at, task.timezone)]]} />
          <AuthErrorState message={actionError} />
          <PrimaryButton title="Nhận việc" loading={busy} disabled={!can(task, 'ACCEPT')} onPress={() => void run('accept', (t, key) => careService.acceptTask(profileId as string, t.task_id, { expected_version: t.version }, key)).then((ok) => ok && back())} />
          <PrimaryButton title="Từ chối" variant="ghost" disabled={!can(task, 'DECLINE') || busy} onPress={() => void run('decline', (t, key) => careService.declineTask(profileId as string, t.task_id, { expected_version: t.version }, key)).then((ok) => ok && back())} />
          {!can(task, 'ACCEPT') ? <NoteText>{tr('Chỉ người được mời, còn đủ quyền với hồ sơ này, mới nhận được việc ở trạng thái "Chờ nhận".')}</NoteText> : null}
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
