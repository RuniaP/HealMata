import { useTranslation } from '../../../../i18n/language';
import React, { useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ConfirmDialog, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useCurrentUser } from '../../../auth';
import { GROUP_BACKEND } from '../../../auth/utils/demoConfig';
import { AuthErrorState } from '../../../auth/components';
import { useSyncStore } from '../../../sync/stores/syncStore';
import { requestAccountDeletion } from '../../services/deletionService';
import { validateDeleteConfirmation } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'DeleteAccount'>;

/** Xóa tài khoản (prototype HM-SCR-21): xem phạm vi và tác động, rồi nhập XOA để gửi yêu cầu. */
export function DeleteAccountScreen({ navigation }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const pending = useSyncStore((s) => s.ops.length);
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Một ý định xóa dùng một khóa: gửi lại sau lỗi mạng không tạo yêu cầu thứ hai.
  const key = useRef(createIdempotencyKey());

  const onSubmit = async () => {
    const error = validateDeleteConfirmation(text);
    setFieldError(error);
    if (error || sending) return;
    setSending(true);
    setActionError(null);
    try {
      await requestAccountDeletion(key.current); // thành công: đã đăng xuất, màn theo dõi hiện ở màn đầu
    } catch {
      setAsking(false);
      setActionError('Chưa gửi được yêu cầu xóa. Tài khoản của bạn chưa thay đổi. Hãy kiểm tra kết nối và thử lại.');
      setSending(false);
    }
  };

  const close = () => {
    setAsking(false);
    setText('');
    setFieldError(null);
  };

  return (
    <ScreenContainer tab="Account" title="Xóa tài khoản" onBack={() => navigation.goBack()}>
      <Card>
        <Text style={styles.heading}>{tr('Xem lại trước khi gửi')}</Text>
        <NoteText>{tr('Yêu cầu dành cho tài khoản')} {user?.fullName ?? ''}{tr('. Các bước xử lý dữ liệu được theo dõi riêng.')}</NoteText>
        <SummaryList
          rows={[
            ['Phiên đăng nhập', 'Khóa khi tiếp nhận hợp lệ'],
            ['Chia sẻ gia đình', 'Thu hồi quyền liên quan'],
            ['Lịch và nhắc', 'Ngừng công việc tương lai'],
            ['Dữ liệu chờ', pending > 0 ? `Không tự gửi sau khi khóa · ${pending} thao tác sẽ bị bỏ` : 'Không tự gửi sau khi khóa'],
            ['Tệp đã tải ngoài app', 'Bạn tự quản lý'],
          ]}
        />
        <AuthErrorState message={actionError} />
        <PrimaryButton title="Xuất dữ liệu trước" variant="secondary" onPress={() => navigation.navigate('ExportData')} />
        {GROUP_BACKEND ? <NoteText>{tr('Backend nhóm chưa hỗ trợ xóa tài khoản.')}</NoteText> : null}
        <PrimaryButton title="Tiếp tục yêu cầu xóa" variant="danger" disabled={GROUP_BACKEND} onPress={() => setAsking(true)} />
      </Card>

      <ConfirmDialog
        visible={asking}
        title="Xác nhận yêu cầu xóa"
        message="Nhập XOA để xác nhận có chủ ý. Tiếp nhận yêu cầu chưa có nghĩa mọi kho đã xử lý xong."
        onRequestClose={close}
        actions={[
          { title: 'Gửi yêu cầu xóa', variant: 'danger', loading: sending, onPress: onSubmit },
          { title: 'Giữ tài khoản', variant: 'secondary', onPress: close },
        ]}
      >
        <AuthInput label="Gõ XOA" value={text} onChangeText={(v) => { setText(v); setFieldError(null); }} error={fieldError} autoCapitalize="characters" autoCorrect={false} />
      </ConfirmDialog>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.sm },
});
