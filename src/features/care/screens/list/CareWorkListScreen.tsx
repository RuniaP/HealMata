import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, SectionHeading, StatusPill } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { AccessDeniedCard } from '../../../family/components';
import { ProfileSwitchBar } from '../../../profile';
import { careService } from '../../services/careService';
import { CARE_STATUS_LABEL, isAttention, taskSubtitle } from '../../utils/careMeta';
import { toCareErrorMessage } from '../../utils/careErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'CareWorkList'>;

/** Việc chăm sóc (prototype HM-SCR-40): các việc đang theo dõi của hồ sơ đang xem. Chủ hồ sơ tạo việc và mời người nhận. */
export function CareWorkListScreen({ navigation }: Props) {
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => careService.listTasks(profileId as string), [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId && access.active, mapError: (e) => toCareErrorMessage(e) });

  if (!access.active) {
    return (
      <ScreenContainer tab="Today" title="Việc chăm sóc" onBack={() => navigation.goBack()}>
        <AccessDeniedCard />
      </ScreenContainer>
    );
  }
  const items = data?.items ?? [];
  return (
    <ScreenContainer tab="Today" title="Việc chăm sóc" onBack={() => navigation.goBack()}>
      <ProfileSwitchBar />
      {!access.isShared ? <GradientButton title="+ Tạo việc chăm sóc" onPress={() => navigation.navigate('CareWorkCreate')} /> : null}
      <SectionHeading title="Việc đang theo dõi" />
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data && items.length === 0 ? (
        <Card>
          <NoteText>{access.isShared ? 'Chưa có việc chăm sóc nào cho hồ sơ này.' : 'Chưa có việc chăm sóc nào. Tạo một việc nhỏ và mời người thân nhận.'}</NoteText>
        </Card>
      ) : null}
      {items.map((t) => (
        <Card key={t.task_id} style={styles.item}>
          <View style={styles.pill}>
            <StatusPill label={CARE_STATUS_LABEL[t.status]} tone={isAttention(t.status) ? 'warn' : 'success'} />
          </View>
          <MenuRow icon="checkmark-circle-outline" title={t.title} subtitle={taskSubtitle(t)} onPress={() => navigation.navigate('CareWorkDetail', { taskId: t.task_id })} isLast />
        </Card>
      ))}
      <PrimaryButton title="Bảng gia đình" variant="secondary" onPress={() => navigation.navigate('CareBoard')} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  item: { padding: 0, overflow: 'hidden' },
  pill: { paddingTop: spacing.smMd, paddingHorizontal: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
