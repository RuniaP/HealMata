import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useActiveProfile } from '../../../auth';
import { careService } from '../../services/careService';
import { historyLine } from '../../utils/careMeta';
import { toCareErrorMessage } from '../../utils/careErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'CareTimeline'>;

/** Lịch sử phối hợp (prototype HM-SCR-47): các sự kiện của một việc, hoặc của mọi việc khi mở từ bảng gia đình. */
export function CareTimelineScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const taskId = route.params?.taskId;
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(async () => {
    const all = (await careService.listTasks(profileId as string)).items;
    return taskId ? all.filter((t) => t.task_id === taskId) : all;
  }, [profileId, taskId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: (e) => toCareErrorMessage(e) });

  const events = (data ?? [])
    .flatMap((t) => t.history.map((h) => ({ ...h, title: t.title, tz: t.timezone })))
    .sort((a, b) => b.at.localeCompare(a.at));
  const title = taskId && data?.[0] ? data[0].title : tr('Timeline phối hợp');

  return (
    <ScreenContainer tab="Today" title="Lịch sử phối hợp" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{title}</Text>
        {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
        {status === 'error' && !data ? (
          <>
            <Text style={styles.error}>{tr(error)}</Text>
            <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
          </>
        ) : null}
        {data && events.length === 0 ? <NoteText>{tr('Chưa có sự kiện nào.')}</NoteText> : null}
        {events.map((e, i) => (
          <View key={`${e.at}-${i}`} style={styles.event}>
            <Text style={styles.eventText}>{taskId ? tr(e.text) : `${e.title}: ${tr(e.text)}`}</Text>
            <Text style={styles.eventMeta}>{tr(historyLine(e, e.tz))}</Text>
          </View>
        ))}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
  event: { paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  eventText: { ...typography.lead, color: colors.textPrimary },
  eventMeta: { ...typography.label, color: colors.textSecondary, marginTop: 2 },
});
