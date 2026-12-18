import { useTranslation } from '../../../../i18n/language';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, MenuRow, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';

type Props = NativeStackScreenProps<AppStackParamList, 'Help'>;

/** Trợ giúp (prototype HM-SCR-20). */
export function HelpScreen({ navigation }: Props) {
  const tr = useTranslation();
  return (
    <ScreenContainer tab="Account" title="Trợ giúp" onBack={() => navigation.goBack()}>
      <Text style={styles.heading}>{tr('Bạn cần hỗ trợ điều gì?')}</Text>
      <Card style={styles.list}>
        <MenuRow icon="help-circle-outline" title={tr('Gửi phản ánh')} subtitle={tr('Chọn vấn đề và theo dõi trong app')} onPress={() => navigation.navigate('SupportCreate')} />
        <MenuRow icon="document-text-outline" title={tr('Yêu cầu của tôi')} subtitle={tr('Xem cập nhật và bổ sung thông tin')} onPress={() => navigation.navigate('SupportCases')} />
        <MenuRow icon="shield-checkmark-outline" title={tr('Dữ liệu và riêng tư')} subtitle={tr('Xuất dữ liệu hoặc yêu cầu xóa')} onPress={() => navigation.navigate('DataAccount')} isLast />
      </Card>
      <Text style={styles.note}>{tr('Kênh hỗ trợ trong bản mẫu. Giờ tiếp nhận thực tế sẽ được công bố khi vận hành.')}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.smMd },
  list: { padding: 0, overflow: 'hidden' },
  note: { ...typography.helper, color: colors.textSecondary },
});
