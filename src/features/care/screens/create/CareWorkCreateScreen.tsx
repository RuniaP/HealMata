import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { careService } from '../../services/careService';
import type { CareTaskDraft } from '../../types';
import { toCareErrorMessage } from '../../utils/careErrors';
import { defaultDueText, parseCareDue, validateCareDue, validateCareNote, validateCareTitle, validateInvitee } from '../../utils/careValidators';

type Props = NativeStackScreenProps<AppStackParamList, 'CareWorkCreate'>;
const FIELDS = ['title', 'note', 'due', 'invitee'] as const;

/** Tạo việc chăm sóc (prototype HM-SCR-41): một việc nhỏ, mời một người đang được chia sẻ nhận việc. */
export function CareWorkCreateScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const loader = useCallback(() => careService.listCandidates(profileId as string), [profileId]);
  const { status, data, reload } = useFocusResource(loader, { enabled: !!profileId && !access.isShared });
  const [draft, setDraft] = useState<CareTaskDraft>(() => ({ title: '', note: '', due: defaultDueText(tz), inviteeId: '' }));
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);
  const key = useRef(createIdempotencyKey()); // một ý định tạo việc dùng một khóa

  if (access.isShared) {
    return (
      <ScreenContainer tab="Today" title="Tạo việc chăm sóc" onBack={() => navigation.goBack()}>
        <Card>
          <NoteText>{tr('Chỉ chủ hồ sơ tạo được việc chăm sóc. Bạn có thể nhận việc được mời và hoàn tất việc.')}</NoteText>
          <PrimaryButton title="Về việc chăm sóc" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      </ScreenContainer>
    );
  }

  const candidates = data?.items ?? [];
  const inviteeId = draft.inviteeId || candidates[0]?.id || '';
  const set = <K extends keyof CareTaskDraft>(k: K, v: CareTaskDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const onSubmit = async () => {
    if (!profileId || saving) return;
    const valid = form.applyErrors({ title: validateCareTitle(draft.title), note: validateCareNote(draft.note), due: validateCareDue(draft.due, tz), invitee: validateInvitee(inviteeId) });
    if (!valid) return;
    setSaving(true);
    setActionError(null);
    try {
      const task = await careService.createTask(profileId, { title: draft.title.trim(), note: draft.note.trim(), due_at: parseCareDue(draft.due, tz), invitee_id: inviteeId }, key.current);
      navigation.replace('CareWorkDetail', { taskId: task.task_id });
    } catch (e) {
      setActionError(toCareErrorMessage(e, true));
      setSaving(false);
    }
  };

  return (
    <ScreenContainer tab="Today" title="Tạo việc chăm sóc" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Một việc nhỏ, cùng quan tâm')}</Text>
        <AuthInput label="Tên việc" value={draft.title} {...form.field('title', (v) => set('title', v))} placeholder="Gọi hỏi thăm mẹ" maxLength={100} />
        <AuthInput label="Nội dung" value={draft.note} {...form.field('note', (v) => set('note', v))} placeholder="Hỏi thăm những việc mẹ cần hỗ trợ hôm nay." multiline />
        <AuthInput label="Thời hạn (YYYY-MM-DD HH:mm, để trống nếu không có)" value={draft.due} {...form.field('due', (v) => set('due', v))} maxLength={16} />
        {status === 'ready' && candidates.length > 0 ? (
          <ChoiceChips label="Mời người nhận" personalLabels options={candidates.map((c) => ({ value: c.id, label: c.name }))} value={inviteeId} onChange={(v) => set('inviteeId', v)} />
        ) : null}
        {status === 'ready' && candidates.length === 0 ? (
          <>
            <NoteText>{tr('Chưa có người đủ quyền. Hãy mời người thân và chờ họ được chia sẻ trước khi giao việc.')}</NoteText>
            <PrimaryButton title="Mời người thân" variant="secondary" onPress={() => navigation.navigate('FamilyInvite')} />
          </>
        ) : null}
        {status === 'error' ? <PrimaryButton title="Tải lại danh sách người nhận" variant="secondary" onPress={() => void reload()} /> : null}
        <AuthErrorState message={actionError} />
        <GradientButton title={saving ? 'Đang tạo...' : 'Tạo việc và gửi lời mời'} onPress={() => void onSubmit()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
