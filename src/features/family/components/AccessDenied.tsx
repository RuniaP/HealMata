import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer } from '../../../components';
import { colors, spacing, typography } from '../../../theme';
import type { AppStackParamList } from '../../../types';
import { useSubjectAccess } from '../../auth';

type Props = { title?: string; onBack?: () => void };

/**
 * Quyền truy cập đã thay đổi (prototype: H.denied). Hiện khi hồ sơ được chia sẻ không còn quyền với nội dung đang mở
 * (grant bị giảm hoặc thu hồi). Dẫn tới xem quyền hiện tại hoặc chọn hồ sơ khác.
 */
export function AccessDeniedCard() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const access = useSubjectAccess();
  return (
    <Card>
      <Text style={styles.title}>Quyền truy cập đã thay đổi</Text>
      <NoteText>Nội dung này hiện không được chia sẻ. Bạn có thể xem lại phạm vi quyền hoặc chọn hồ sơ khác.</NoteText>
      {access.grantId ? <GradientButton title="Xem quyền hiện tại" onPress={() => navigation.navigate('FamilyGrantDetail', { grantId: access.grantId as string })} /> : null}
      <PrimaryButton title="Chọn hồ sơ khác" variant="secondary" onPress={() => navigation.navigate('ProfileSelect')} />
    </Card>
  );
}

/** Màn đầy đủ (có tiêu đề, nút quay lại) hiển thị AccessDeniedCard. */
export function AccessDeniedScreen({ title, onBack }: Props) {
  return (
    <ScreenContainer title={title} onBack={onBack}>
      <AccessDeniedCard />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
