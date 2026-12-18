import { useTranslation } from '../../../../i18n/language';
import React, { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, GradientButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { todayDateString } from '../../../../utils/dateTime';
import { useCurrentUser } from '../../../auth';
import { AuthErrorState } from '../../../auth/components';
import { canSimulateStore, plusService, simulatedStoreReceipt } from '../../services/plusService';
import { PLUS_PRICE_VND, addMonths, formatDmy, formatVnd } from '../../utils/plusMeta';
import { toPlusErrorMessage } from '../../utils/plusErrors';

type Props = NativeStackScreenProps<AppStackParamList, 'PlusCheckout'>;

/** Xem lại gói đăng ký (prototype HM-SCR-35 · Checkout). */
export function PlusCheckoutScreen({ navigation }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Một ý định mua dùng một khóa và một biên nhận: bấm lại hoặc gửi lại sau lỗi mạng không mua hai lần.
  const key = useRef(createIdempotencyKey());
  const receipt = useRef(simulatedStoreReceipt());
  const simulate = canSimulateStore();

  const onBuy = async () => {
    if (buying) return;
    setBuying(true);
    setError(null);
    try {
      await plusService.purchase({ store_receipt: receipt.current }, key.current);
      navigation.replace('PlusManage'); // chờ xác minh
    } catch (e) {
      setError(toPlusErrorMessage(e, true));
      setBuying(false);
    }
  };

  return (
    <ScreenContainer tab="Account" title="Xem lại gói đăng ký" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Family Plus · Hàng tháng')}</Text>
        <SummaryList
          rows={[
            ['Giá kỳ đầu', formatVnd(PLUS_PRICE_VND)],
            ['Gia hạn tiếp theo', `${formatDmy(addMonths(todayDateString(), 1))} · ${formatVnd(PLUS_PRICE_VND)}`],
            ['Tài khoản nhận gói', user?.fullName || user?.email || ''],
            ['Kênh', 'Mua trong ứng dụng'],
          ]}
        />
        <NoteText>{tr(simulate ? 'Trong bản mẫu, nút dưới mô phỏng kết quả từ cửa hàng. Không có giao dịch tiền thật.' : 'Chưa kết nối cửa hàng ứng dụng nên chưa mua được trong bản này.')}</NoteText>
        <AuthErrorState message={error} />
        {simulate ? <GradientButton title={buying ? 'Đang gửi...' : 'Mô phỏng xác nhận mua'} onPress={() => void onBuy()} /> : null}
        <PrimaryButton title="Quay lại offer" variant="ghost" onPress={() => navigation.goBack()} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
