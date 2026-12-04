import React from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, MenuRow, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useSyncStore } from '../../../sync/stores/syncStore';

type Props = NativeStackScreenProps<AppStackParamList, 'DataAccount'>;

/** Dữ liệu và tài khoản (prototype HM-SCR-19 phụ): xuất dữ liệu, yêu cầu xóa tài khoản, thao tác chờ đồng bộ. */
export function DataAccountScreen({ navigation }: Props) {
  const pending = useSyncStore((s) => s.ops.length);
  return (
    <ScreenContainer tab="Account" title="Dữ liệu và tài khoản" onBack={() => navigation.goBack()}>
      <Text style={styles.heading}>Bạn quản lý dữ liệu của mình</Text>
      <Card style={styles.list}>
        <MenuRow icon="download-outline" title="Xuất dữ liệu gốc" subtitle="Không yêu cầu gói Plus" onPress={() => navigation.navigate('ExportData')} />
        <MenuRow icon="trash-outline" title="Xóa tài khoản" subtitle="Xem phạm vi và tác động trước khi gửi" onPress={() => navigation.navigate('DeleteAccount')} />
        <MenuRow icon="sync-outline" title="Thao tác chờ đồng bộ" subtitle={`${pending} thao tác của tài khoản này`} onPress={() => navigation.navigate('Sync')} isLast />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.smMd },
  list: { padding: 0, overflow: 'hidden' },
});
