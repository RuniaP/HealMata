import { useTranslation } from '../../../../i18n/language';
import React, { useRef, useState } from 'react';
import { Text, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile } from '../../../auth';
import { familyService } from '../../services';
import { dataScopeText, toFamilyErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'FamilyInviteReview'>;

/** Xem lại lời mời (prototype HM-SCR-07 review). */
export function InviteReviewScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { draft } = route.params;
  const profile = useActiveProfile();
  const key = useRef(createIdempotencyKey());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onCreate = async () => {
    if (saving || !profile) return;
    setSaving(true);
    setError(null);
    try {
      const inv = await familyService.api.createInvitation(
        profile.profileId,
        { recipient_name: draft.recipientName, recipient_email: draft.recipientEmail, scopes: draft.scopes },
        key.current,
      );
      navigation.pop(2); // về tab Gia đình rồi mở lời mời vừa tạo
      navigation.navigate('FamilyInviteShare', { invitationId: inv.invitation_id });
    } catch (e) {
      setError(toFamilyErrorMessage(e, true));
      setSaving(false);
    }
  };

  return (
    <ScreenContainer tab="Family" title="Xem lại lời mời" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.title}>
          {profile?.displayName ?? ''} → {draft.recipientName}
        </Text>
        <SummaryList
          rows={[
            ['Người chia sẻ', profile?.displayName ?? ''],
            ['Người nhận', draft.recipientName],
            ['Email', draft.recipientEmail],
            ['Dữ liệu', dataScopeText(draft.scopes)],
            ['Nhập hộ', draft.scopes.write ? 'Cho phép' : 'Không cho phép'],
            ['Hiệu chỉnh', draft.scopes.edit ? 'Cho phép' : 'Không cho phép'],
            ['Kích hoạt', 'Người nhận đồng ý → chủ hồ sơ xác nhận đúng người'],
          ]}
        />
        <AuthErrorState message={error} />
        <PrimaryButton title="Tạo lời mời" onPress={onCreate} loading={saving} />
        <PrimaryButton title="Quay lại chọn quyền" variant="ghost" disabled={saving} onPress={() => navigation.goBack()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm } });
