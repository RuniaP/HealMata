import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { DoctorSimulator } from '../../components';
import { consultService } from '../../services/consultService';
import { shareDocumentText } from '../../services/documentShare';
import { toConsultErrorMessage } from '../../utils/consultErrors';
import { DOCUMENT_PENDING_NOTE, documentFilename, documentPill, documentRows, documentText } from '../../utils/consultMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'ConsultDocument'>;

/** Tài liệu tư vấn (prototype HM-SCR-63). */
export function ConsultDocumentScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { bookingId } = route.params;
  const loader = useCallback(() => consultService.getDocument(bookingId), [bookingId]);
  const { status, data: d, error, reload } = useFocusResource(loader, { mapError: (e) => toConsultErrorMessage(e) });
  const [shareError, setShareError] = useState<string | null>(null);

  const onDownload = async () => {
    if (!d || d.status !== 'PUBLISHED') return;
    setShareError(null);
    try {
      await shareDocumentText(documentFilename(d), documentText(d));
    } catch {
      setShareError('Chưa mở được khay chia sẻ. Hãy thử lại.');
    }
  };

  return (
    <ScreenContainer tab="Today" title="Tài liệu tư vấn" onBack={() => navigation.goBack()}>
      {status === 'loading' && !d ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !d ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}
      {d && d.status !== 'PUBLISHED' ? (
        <Card>
          <Text style={styles.heading}>{tr('Tài liệu đang được chuẩn bị')}</Text>
          <NoteText>{tr(DOCUMENT_PENDING_NOTE)}</NoteText>
          <GradientButton title="Theo dõi kết quả phiên" onPress={() => navigation.navigate('ConsultAfter', { bookingId })} />
          <DoctorSimulator bookingId={bookingId} serviceConfirmed published={false} onChanged={() => void reload()} />
        </Card>
      ) : null}
      {d && d.status === 'PUBLISHED' ? (
        <Card>
          <Text style={styles.heading}>{d.title}</Text>
          <StatusPill label={documentPill(d)} tone="success" />
          <SummaryList rows={documentRows(d)} />
          <Text style={styles.body}>{d.body}</Text>
          {d.previous_versions > 0 ? <NoteText>{tr(`Có ${d.previous_versions} phiên bản cũ được bảo lưu.`)}</NoteText> : null}
          <AuthErrorState message={shareError} />
          <GradientButton title="Tải tài liệu" onPress={() => void onDownload()} />
          <PrimaryButton title="Phản ánh về tài liệu" variant="secondary" onPress={() => navigation.navigate('SupportCreate', { reference: bookingId, category: 'CLINICAL' })} />
          <DoctorSimulator bookingId={bookingId} serviceConfirmed published onChanged={() => void reload()} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  body: { ...typography.lead, color: colors.textPrimary, marginVertical: spacing.md },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
