import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, ConfirmDialog, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { useConnectivityStore } from '../../../../services/connectivity';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useSyncStore } from '../../stores';
import type { QueuedOp, SyncReport } from '../../types';
import { OP_LABEL, OP_STATUS_LABEL, opSubtitle, shortOpId } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'Sync'>;

const reportText = (r: SyncReport): string => {
  if (r.authRequired) return 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại để đồng bộ.';
  if (r.offline) return 'Chưa có kết nối. Các thao tác vẫn được giữ trên máy.';
  if (r.sent === 0 && r.remaining === 0) return 'Tài khoản này không có dữ liệu chờ.';
  const parts = [`Đã đồng bộ ${r.sent} thao tác đúng tài khoản.`];
  if (r.conflicts > 0) parts.push(`${r.conflicts} thao tác cần xem lại vì dữ liệu nguồn đã đổi.`);
  if (r.failed > 0) parts.push(`${r.failed} thao tác bị máy chủ từ chối.`);
  return parts.join(' ');
};

/** Đồng bộ dữ liệu (prototype HM-SCR-38): các thao tác lưu trên máy của tài khoản đang đăng nhập. */
export function SyncScreen({ navigation }: Props) {
  const tr = useTranslation();
  const { ops, syncing, report, load, syncNow, remove } = useSyncStore();
  const offline = useConnectivityStore((s) => !s.online || s.simulatedOffline);
  const simulated = useConnectivityStore((s) => s.simulatedOffline);
  const [needConnection, setNeedConnection] = useState(false);
  const [discarding, setDiscarding] = useState<QueuedOp | null>(null);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onSync = async () => {
    if (useConnectivityStore.getState().isOffline()) {
      setNeedConnection(true);
      return;
    }
    await syncNow();
  };

  const onReconnect = async () => {
    const online = await useConnectivityStore.getState().probe();
    setNeedConnection(false);
    if (online) await syncNow();
  };

  const hasConflict = ops.some((o) => o.status === 'CONFLICT');

  return (
    <ScreenContainer tab="Family" title="Đồng bộ dữ liệu" onBack={() => navigation.goBack()}>
      <NoteText>{tr(offline ? 'Bạn đang offline. Dữ liệu lưu trên máy chưa được server nhận.' : 'Kiểm tra từng thao tác trước khi gỡ trạng thái chờ.')}</NoteText>
      <Card style={styles.list}>
        <Text style={styles.heading}>{tr('Thao tác của tài khoản này')}</Text>
        {ops.length === 0 ? (
          <NoteText>{tr('Không có thao tác chờ của tài khoản đang đăng nhập.')}</NoteText>
        ) : (
          ops.map((op, i) => (
            <MenuRow
              key={op.id}
              icon={op.status === 'QUEUED' ? 'cloud-offline-outline' : 'alert-circle-outline'}
              title={tr(OP_LABEL[op.kind])}
              subtitle={tr(opSubtitle(op))}
              trailing={<StatusPill label={OP_STATUS_LABEL[op.status]} tone="warn" />}
              onPress={() => setDiscarding(op)}
              isLast={i === ops.length - 1}
            />
          ))
        )}
      </Card>
      {report ? <NoteText>{tr(reportText(report))}</NoteText> : null}
      <GradientButton title={syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'} onPress={() => void onSync()} />
      <PrimaryButton title="Xem cách xử lý xung đột" variant="secondary" onPress={() => navigation.navigate('SyncConflict')} />
      {hasConflict ? <NoteText>{tr('Có thao tác cần xem lại: dữ liệu nguồn đã được cập nhật trước khi thao tác của bạn được gửi.')}</NoteText> : null}
      {__DEV__ ? (
        <PrimaryButton
          title={simulated ? 'Test: tắt giả lập offline' : 'Test: giả lập offline'}
          variant="ghost"
          onPress={() => useConnectivityStore.getState().setSimulatedOffline(!simulated)}
        />
      ) : null}

      <ConfirmDialog
        visible={needConnection}
        title="Cần kết nối để tiếp tục"
        message="Thao tác này chưa được gửi. Bản nhập vẫn được giữ trên máy."
        onRequestClose={() => setNeedConnection(false)}
        actions={[
          { title: 'Kết nối lại', variant: 'primary', onPress: onReconnect },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setNeedConnection(false) },
        ]}
      />
      <ConfirmDialog
        visible={!!discarding}
        title="Bỏ thao tác trên máy?"
        message={
          discarding
            ? `${OP_LABEL[discarding.kind]} · ${shortOpId(discarding.id)}\n\n${
                discarding.uncertain
                  ? 'Thao tác này có thể đã được máy chủ nhận. Bỏ trên máy không hoàn tác phía máy chủ.'
                  : 'Dữ liệu này chưa được gửi và sẽ bị xóa khỏi máy. Dữ liệu đã có trên máy chủ không thay đổi.'
              }`
            : undefined
        }
        onRequestClose={() => setDiscarding(null)}
        actions={[
          {
            title: 'Bỏ thao tác',
            variant: 'danger',
            onPress: async () => {
              if (discarding) await remove(discarding.id);
              setDiscarding(null);
            },
          },
          { title: 'Quay lại', variant: 'secondary', onPress: () => setDiscarding(null) },
        ]}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: 0, overflow: 'hidden' },
  heading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
});
