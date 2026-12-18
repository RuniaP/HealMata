import { useTranslation } from '../../../../i18n/language';
import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { todayDateString } from '../../../../utils/dateTime';
import { usePlusEntitlement } from '../../hooks';
import { PLUS_PRICE_VND, PLUS_STATUS_LABEL, formatVnd, hasOpenPlan } from '../../utils/plusMeta';

type Props = NativeStackScreenProps<AppStackParamList, 'Subscription'>;

/** Family Plus (prototype HM-SCR-35): quyền lợi và giá. */
export function PlusOfferScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { status, data: e, error, reload } = usePlusEntitlement();
  const open = e ? hasOpenPlan(e, todayDateString()) : false;

  return (
    <ScreenContainer tab="Account" title="Family Plus" onBack={() => navigation.goBack()}>
      <Card style={styles.hero}>
        <View style={styles.heroRow}>
          <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
          <View style={styles.heroText}>
            <Text style={styles.eyebrow}>FAMILY PLUS</Text>
            <Text style={styles.heading}>{tr('Thêm góc nhìn cho cả nhà')}</Text>
            <Text style={styles.lead}>{tr('Báo cáo và mẫu tổng hợp mở rộng.')}</Text>
          </View>
        </View>
      </Card>

      {status === 'loading' && !e ? <ActivityIndicator color={colors.primary} /> : null}
      {status === 'error' && !e ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}

      <Card>
        <Text style={styles.heading}>{tr(`${formatVnd(PLUS_PRICE_VND)} / tháng`)}</Text>
        {e && open ? <StatusPill label={PLUS_STATUS_LABEL[e.status]} tone={e.status === 'PENDING' ? 'warn' : 'success'} /> : null}
        <SummaryList rows={[['Chu kỳ', '1 tháng'], ['Gia hạn', 'Tự động nếu chưa hủy'], ['Bắt đầu', 'Sau khi xác minh giao dịch']]} />
        {open ? (
          <>
            <NoteText>{tr('Bạn đã có gói Family Plus hoặc gói đang chờ xác minh.')}</NoteText>
            <GradientButton title="Xem quyền lợi của bạn" onPress={() => navigation.navigate('PlusManage')} />
          </>
        ) : (
          <GradientButton title="Xem lại và chọn mua" onPress={() => navigation.navigate('PlusCheckout')} />
        )}
      </Card>

      <Card>
        <Text style={styles.heading}>{tr('Các quyền cơ bản luôn có')}</Text>
        <NoteText>{tr('Ghi thuốc, nhập sức khỏe, biểu đồ cơ bản và xuất dữ liệu gốc vẫn dùng được. Plus không cấp thêm quyền truy cập hồ sơ người thân.')}</NoteText>
        <PrimaryButton title="Quản lý / khôi phục gói" variant="secondary" onPress={() => navigation.navigate('PlusManage')} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.mint, borderColor: colors.mint },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  eyebrow: { ...typography.label, color: colors.textSecondary },
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
  lead: { ...typography.lead, color: colors.textSecondary },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
