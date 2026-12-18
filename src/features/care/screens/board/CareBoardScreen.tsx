import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, MenuRow, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { AccessDeniedCard } from '../../../family/components';
import { careService } from '../../services/careService';
import { CARE_STATUS_LABEL } from '../../utils/careMeta';
import { toCareErrorMessage } from '../../utils/careErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'CareBoard'>;

/** Bảng chăm sóc gia đình (prototype HM-SCR-44): các việc, timeline phối hợp và nhắc phối hợp của một hồ sơ. */
export function CareBoardScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => careService.listTasks(profileId as string), [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId && access.active, mapError: (e) => toCareErrorMessage(e) });

  if (!access.active) {
    return (
      <ScreenContainer tab="Today" title="Bảng chăm sóc gia đình" onBack={() => navigation.goBack()}>
        <AccessDeniedCard />
      </ScreenContainer>
    );
  }
  const items = data?.items ?? [];
  const events = items.reduce((n, t) => n + t.history.length, 0);
  return (
    <ScreenContainer tab="Today" title="Bảng chăm sóc gia đình" onBack={() => navigation.goBack()}>
      <Card style={styles.list}>
        <Text style={styles.heading}>{tr('Cùng chăm sóc')} {profile?.displayName ?? ''}</Text>
        {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
        {status === 'error' && !data ? (
          <>
            <Text style={styles.error}>{tr(error)}</Text>
            <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
          </>
        ) : null}
        {data && items.length === 0 ? <NoteText>{tr('Chưa có việc chăm sóc nào.')}</NoteText> : null}
        {items.map((t) => (
          <MenuRow key={t.task_id} icon="checkmark-circle-outline" title={t.title} subtitle={tr(CARE_STATUS_LABEL[t.status])} onPress={() => navigation.navigate('CareWorkDetail', { taskId: t.task_id })} />
        ))}
        <MenuRow icon="time-outline" title={tr('Timeline phối hợp')} subtitle={tr(`${events} sự kiện`)} onPress={() => navigation.navigate('CareTimeline', {})} />
        <MenuRow icon="notifications-outline" title={tr('Nhắc phối hợp')} subtitle={tr('Tách riêng với nhắc thuốc')} onPress={() => navigation.navigate('CareReminders')} isLast />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, overflow: 'hidden' },
  heading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, paddingHorizontal: spacing.md },
});
