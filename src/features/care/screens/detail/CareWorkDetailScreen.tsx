import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { queuedWrite } from '../../../sync/services/queuedWrite';
import { useSyncStore } from '../../../sync/stores/syncStore';
import type { CareCompletePayload } from '../../../sync/types';
import { canSimulateCareOtherSide, simulateCare } from '../../api/devTools';
import { CareTaskState } from '../../components';
import { useCareTask } from '../../hooks';
import { careService } from '../../services/careService';
import { CARE_STATUS_LABEL, can, isAttention, taskInfoRows } from '../../utils/careMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'CareWorkDetail'>;

/** Chi tiết việc chăm sóc (prototype HM-SCR-42): theo trạng thái và vai của người xem. */
export function CareWorkDetailScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { taskId } = route.params;
  const { task, status, error, reload, busy, actionError, run, profileId } = useCareTask(taskId);
  const [completing, setCompleting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // Hoàn tất khi offline: đã lưu trên máy, chờ đồng bộ.
  const queued = useSyncStore((s) => s.ops.some((o) => o.kind === 'CARE_COMPLETE' && o.status !== 'FAILED' && (o.payload as CareCompletePayload).taskId === taskId));

  const onComplete = async () => {
    await run('complete', async (t, key) => {
      const send = () => careService.completeTask(profileId as string, t.task_id, { expected_version: t.version }, key);
      // Người hiện hành hoàn tất được cả khi offline (prototype): mất mạng thì lưu trên máy chờ đồng bộ.
      await queuedWrite({ id: key, profileId: profileId as string, kind: 'CARE_COMPLETE', dedupeKey: `care-complete:${t.task_id}`, payload: { taskId: t.task_id, expectedVersion: t.version } }, send);
    });
    setCompleting(false);
  };
  const onCancel = async () => {
    await run('cancel', (t, key) => careService.cancelTask(profileId as string, t.task_id, { expected_version: t.version }, key));
    setCancelling(false);
  };

  const sim = (fn: () => void) => {
    fn();
    void reload();
  };

  return (
    <ScreenContainer tab="Today" title="Chi tiết việc chăm sóc" onBack={() => navigation.goBack()}>
      <CareTaskState status={status} task={task} error={error} onRetry={() => void reload()} />
      {task ? (
        <Card>
          <Text style={styles.heading}>{task.title}</Text>
          <View style={styles.pill}>
            {queued && task.status === 'ACCEPTED' ? <StatusPill label="Đã lưu trên máy · Chờ gửi" tone="warn" /> : <StatusPill label={CARE_STATUS_LABEL[task.status]} tone={isAttention(task.status) ? 'warn' : 'success'} />}
          </View>
          {task.note ? <NoteText>{task.note}</NoteText> : null}
          <SummaryList rows={taskInfoRows(task)} />
          <AuthErrorState message={actionError} />
          {task.status === 'PENDING_ACCEPT' && can(task, 'ACCEPT') ? <GradientButton title="Xem lời mời nhận việc" onPress={() => navigation.navigate('CareWorkInvite', { taskId })} /> : null}
          {can(task, 'ACCEPT_HANDOFF') ? <GradientButton title="Phản hồi bàn giao" onPress={() => navigation.navigate('CareHandoffRespond', { taskId })} /> : null}
          {queued && can(task, 'COMPLETE') ? <PrimaryButton title="Xem thao tác chờ gửi" onPress={() => navigation.navigate('Sync')} /> : null}
          {can(task, 'COMPLETE') && !queued ? <PrimaryButton title="Hoàn tất việc" onPress={() => setCompleting(true)} /> : null}
          {can(task, 'REQUEST_HANDOFF') ? <PrimaryButton title="Yêu cầu bàn giao" variant="secondary" onPress={() => navigation.navigate('CareHandoff', { taskId })} /> : null}
          {can(task, 'REASSIGN') ? <GradientButton title="Phân công lại việc" onPress={() => navigation.navigate('CareReassign', { taskId })} /> : null}
          <PrimaryButton title="Lịch sử phối hợp" variant="ghost" onPress={() => navigation.navigate('CareTimeline', { taskId })} />
          {task.my_role === 'OWNER' ? <PrimaryButton title="Hủy việc" variant="ghost" disabled={!can(task, 'CANCEL')} onPress={() => setCancelling(true)} /> : null}
          {canSimulateCareOtherSide() && profileId ? (
            <>
              {task.status === 'PENDING_ACCEPT' && !can(task, 'ACCEPT') ? (
                <>
                  <PrimaryButton title="Test: người được mời nhận việc" variant="ghost" onPress={() => sim(() => simulateCare.inviteeAccepts(profileId, taskId))} />
                  <PrimaryButton title="Test: người được mời từ chối" variant="ghost" onPress={() => sim(() => simulateCare.inviteeDeclines(profileId, taskId))} />
                </>
              ) : null}
              {task.status === 'ACCEPTED' && !can(task, 'COMPLETE') && !task.handoff ? <PrimaryButton title="Test: người hiện hành hoàn tất" variant="ghost" onPress={() => sim(() => simulateCare.assigneeCompletes(profileId, taskId))} /> : null}
              {task.handoff && !can(task, 'ACCEPT_HANDOFF') ? (
                <>
                  <PrimaryButton title="Test: người nhận bàn giao chấp nhận" variant="ghost" onPress={() => sim(() => simulateCare.recipientAcceptsHandoff(profileId, taskId))} />
                  <PrimaryButton title="Test: người nhận bàn giao từ chối" variant="ghost" onPress={() => sim(() => simulateCare.recipientDeclinesHandoff(profileId, taskId))} />
                </>
              ) : null}
            </>
          ) : null}
        </Card>
      ) : null}
      {task ? <NoteText>{tr('Hoàn tất việc không tạo bản ghi thuốc hoặc số đo sức khỏe.')}</NoteText> : null}

      <ConfirmDialog
        visible={completing}
        title="Hoàn tất việc chăm sóc?"
        message={task ? `Việc: ${task.title}\nNgười hiện hành: ${task.assignee?.name ?? ''}\n\nXác nhận hoàn tất việc phối hợp. Nếu cần ghi thuốc hoặc sức khỏe, hãy thao tác riêng.` : undefined}
        onRequestClose={() => setCompleting(false)}
        actions={[
          { title: 'Xác nhận hoàn tất', variant: 'primary', loading: busy, onPress: onComplete },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setCompleting(false) },
        ]}
      />
      <ConfirmDialog
        visible={cancelling}
        title="Hủy việc chăm sóc?"
        message={task ? `Việc: ${task.title}\n\nViệc sẽ dừng; người được mời hoặc người hiện hành không cần làm nữa. Lịch sử phối hợp vẫn được giữ.` : undefined}
        onRequestClose={() => setCancelling(false)}
        actions={[
          { title: 'Hủy việc', variant: 'danger', loading: busy, onPress: onCancel },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setCancelling(false) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  pill: { marginBottom: spacing.sm },
});
