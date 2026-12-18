import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { supportService } from '../../services/supportService';
import { toSupportErrorMessage } from '../../utils/supportErrors';
import { NO_CASE_NOTE, caseSubtitle, caseTitle, matchCase } from '../../utils/supportMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'SupportCases'>;

/** Danh sách phản ánh của tôi (prototype HM-SCR-65, phần tìm theo mã ca hoặc tham chiếu). */
export function SupportCasesScreen({ navigation }: Props) {
  const tr = useTranslation();
  const loader = useCallback(() => supportService.listCases(), []);
  const { status, data, error, reload } = useFocusResource(loader, { mapError: (e) => toSupportErrorMessage(e) });
  const [query, setQuery] = useState('');
  const items = data?.items ?? [];
  const shown = items.filter((c) => matchCase(c, query));

  return (
    <ScreenContainer tab="Account" title="Yêu cầu của tôi" onBack={() => navigation.goBack()}>
      {status === 'loading' && !data ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {data && items.length === 0 ? (
        <Card>
          <Text style={styles.heading}>{tr('Chưa có phản ánh')}</Text>
          <NoteText>{tr(NO_CASE_NOTE)}</NoteText>
          <GradientButton title="Tạo phản ánh" onPress={() => navigation.navigate('SupportCreate')} />
        </Card>
      ) : null}
      {data && items.length > 0 ? (
        <>
          <Card>
            <Text style={styles.heading}>{tr('Danh sách phản ánh')}</Text>
            <AuthInput label="Tìm theo mã ca hoặc tham chiếu" value={query} onChangeText={setQuery} autoCapitalize="none" returnKeyType="search" />
            {shown.length === 0 ? <NoteText>{tr('Không có kết quả phù hợp.')}</NoteText> : null}
          </Card>
          {shown.length > 0 ? (
            <Card style={styles.list}>
              {shown.map((c, i) => (
                <MenuRow key={c.case_id} icon="document-text-outline" title={tr(caseTitle(c))} subtitle={tr(caseSubtitle(c))} onPress={() => navigation.navigate('SupportCaseDetail', { caseId: c.case_id })} isLast={i === shown.length - 1} />
              ))}
            </Card>
          ) : null}
          <PrimaryButton title="Tạo phản ánh khác" variant="ghost" onPress={() => navigation.navigate('SupportCreate')} />
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  list: { padding: 0, overflow: 'hidden' },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
