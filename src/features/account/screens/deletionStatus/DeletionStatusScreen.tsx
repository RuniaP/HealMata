import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, NoteText, PrimaryButton, ScreenContainer, StatusPill, SummaryList } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useDeletionRequestStore } from '../../stores';

type Props = NativeStackScreenProps<AuthStackParamList, 'DeletionStatus'>;

const done = (v?: boolean) => (v ? 'Đã xử lý' : 'Đang chờ');

/** Theo dõi yêu cầu xóa (prototype HM-SCR-21 · s21-status). */
export function DeletionStatusScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { request, status, error, checking, load, poll, dismiss } = useDeletionRequestStore();

  useFocusEffect(
    useCallback(() => {
      void load().then(() => useDeletionRequestStore.getState().poll());
    }, [load]),
  );

  if (!request) {
    return (
      <ScreenContainer title="Theo dõi yêu cầu xóa" onBack={() => navigation.navigate('Welcome')}>
        <Card>
          <NoteText>{tr('Không có yêu cầu xóa nào đang được theo dõi trên thiết bị này.')}</NoteText>
          <PrimaryButton title="Về màn đầu" variant="secondary" onPress={() => navigation.navigate('Welcome')} />
        </Card>
      </ScreenContainer>
    );
  }

  const complete = status?.status === 'COMPLETE';
  return (
    <ScreenContainer title="Theo dõi yêu cầu xóa" onBack={() => navigation.navigate('Welcome')}>
      <Card>
        <Text style={styles.heading}>{tr('Yêu cầu')} {request.requestId}</Text>
        <StatusPill label={complete ? 'Hoàn tất theo phạm vi xử lý' : 'Đã tiếp nhận · Đang xử lý'} tone={complete ? 'success' : 'warn'} />
        <SummaryList
          rows={[
            ['Hồ sơ hoạt động', done(status?.stores.profile)],
            ['Dữ liệu sức khỏe', done(status?.stores.health)],
            ['Kho tệp', done(status?.stores.files)],
          ]}
        />
        <NoteText>{tr('Mã yêu cầu là kênh theo dõi tối thiểu sau khi phiên bị khóa. Chính sách giữ lại thực tế cần được chốt trước vận hành.')}</NoteText>
        <AuthErrorState message={error} />
        <PrimaryButton title={checking ? 'Đang kiểm tra...' : 'Kiểm tra tiến độ'} onPress={() => void poll()} />
        {complete ? <PrimaryButton title="Ẩn thông báo này" variant="secondary" onPress={() => void dismiss().then(() => navigation.navigate('Welcome'))} /> : null}
        <PrimaryButton title="Về màn đầu" variant="ghost" onPress={() => navigation.navigate('Welcome')} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
