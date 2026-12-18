import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { CareTaskState } from '../../components';
import { useCareTask } from '../../hooks';
import { careService } from '../../services/careService';
import { can, taskInfoRows } from '../../utils/careMeta';
import { toCareErrorMessage } from '../../utils/careErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'CareReassign'>;

/** Phân công lại việc (prototype HM-SCR-42 · Reassign): sau khi người được mời từ chối hoặc quyền thay đổi, chủ hồ sơ chọn lại người đủ quyền. */
export function CareReassignScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { taskId } = route.params;
  const { task, status, error, reload, busy, actionError, run, profileId } = useCareTask(taskId);
  const loader = useCallback(() => careService.listCandidates(profileId as string), [profileId]);
  const candidatesRes = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toCareErrorMessage(e) });
  const [pick, setPick] = useState('');
  const candidates = candidatesRes.data?.items ?? [];
  const chosen = pick || candidates[0]?.id || '';

  return (
    <ScreenContainer tab="Today" title="Phân công lại việc" onBack={() => navigation.goBack()}>
      <CareTaskState status={status} task={task} error={error} onRetry={() => void reload()} />
      {task && !can(task, 'REASSIGN') ? (
        <Card>
          <NoteText>{tr('Chỉ chủ hồ sơ phân công lại được, và chỉ khi việc ở trạng thái "Cần phân công lại".')}</NoteText>
          <PrimaryButton title="Về việc chăm sóc" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
      {task && can(task, 'REASSIGN') ? (
        <Card>
          <Text style={styles.heading}>{task.title}</Text>
          <SummaryList rows={taskInfoRows(task)} />
          {candidatesRes.status === 'ready' && candidates.length > 0 ? (
            <>
              <ChoiceChips label="Mời người nhận" personalLabels options={candidates.map((c) => ({ value: c.id, label: c.name }))} value={chosen} onChange={setPick} />
              <AuthErrorState message={actionError} />
              <GradientButton
                title={busy ? 'Đang gửi...' : 'Gửi lời mời nhận lại việc'}
                onPress={() => void run('reassign', (t, key) => careService.reassignTask(profileId as string, t.task_id, { expected_version: t.version, invitee_id: chosen }, key)).then((ok) => ok && navigation.replace('CareWorkDetail', { taskId }))}
              />
            </>
          ) : null}
          {candidatesRes.status === 'ready' && candidates.length === 0 ? (
            <>
              <NoteText>{tr('Chưa có người đủ quyền. Hãy kết nối hoặc cấp lại quyền có sự đồng ý trước khi phân công.')}</NoteText>
              <PrimaryButton title="Mời hoặc cấp lại quyền" variant="secondary" onPress={() => navigation.navigate('FamilyInvite')} />
            </>
          ) : null}
          <PrimaryButton title="Về việc chăm sóc" variant="ghost" onPress={() => navigation.goBack()} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
