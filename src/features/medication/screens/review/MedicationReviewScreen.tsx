import { useReminderStore } from '../../../reminders/stores/reminderStore';
import React, { useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useActiveProfile } from '../../../auth';
import { medicationService } from '../../services';
import { ApiError } from '../../../../services/apiClient';
import { draftToCreateRequest, draftToRecurrence, isStaleScheduleError, repeatLabel, toScheduleErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'MedicationReview'>;

/** Xem lại lịch trước khi lưu (prototype HM-SCR-11 review). Gửi lệnh ghi với Idempotency-Key ổn định cho cùng một ý định. */
export function MedicationReviewScreen({ navigation, route }: Props) {
  const { mode, scheduleId, version, draft } = route.params;
  const profile = useActiveProfile();
  const timezone = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const key = useRef(createIdempotencyKey()); // giữ nguyên khi bấm lại sau lỗi mạng, để server không ghi trùng
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lịch đã đổi hoặc đã dừng ở nơi khác (409): phải tải lại bản mới nhất, không lưu tiếp được.
  const [stale, setStale] = useState(false);

  const onSave = async () => {
    if (saving || !profile) return;
    setSaving(true);
    setError(null);
    try {
      if (mode === 'edit' && scheduleId) {
        const body = draftToCreateRequest(draft, timezone);
        await medicationService.updateSchedule(profile.profileId, scheduleId, { ...body, expected_version: version ?? 0 }, key.current);
        void useReminderStore.getState().refreshIfEnabled(); // lịch đổi → đặt lại lời nhắc
        navigation.pop(2); // về lại chi tiết lịch (tự tải lại khi focus)
      } else {
        const res = await medicationService.createSchedule(profile.profileId, draftToCreateRequest(draft, timezone), key.current);
        void useReminderStore.getState().refreshIfEnabled();
        navigation.pop(2); // về tab Thuốc rồi mở chi tiết lịch vừa tạo
        navigation.navigate('MedicationDetail', { scheduleId: res.schedule_id });
      }
    } catch (e) {
      setError(toScheduleErrorMessage(e, true));
      setStale(isStaleScheduleError(e));
      // Cùng khóa nhưng nội dung khác bị backend từ chối: tạo khóa mới cho lần bấm sau.
      if (e instanceof ApiError && e.code === 'OPERATION_KEY_REUSED') key.current = createIdempotencyKey();
      setSaving(false);
    }
  };

  return (
    <ScreenContainer tab="Medication" title="Xem lại lịch" onBack={() => navigation.goBack()}>
      <Card>
        <SummaryList
          rows={[
            ['Thuốc', draft.name.trim()],
            ['Hướng dẫn', draft.instruction.trim() || '—'],
            ['Lặp', repeatLabel(draftToRecurrence(draft))],
            ['Giờ', draft.time.trim()],
            ['Bắt đầu', draft.startDate.trim()],
            ['Kết thúc', draft.endDate.trim() || 'Không đặt'],
            ['Múi giờ', timezone],
            ['Hồ sơ', profile?.displayName ?? ''],
            ['Áp dụng', 'Từ lần dùng tiếp theo'],
          ]}
        />
        <NoteText>Lịch sử ghi nhận đã có được giữ nguyên.</NoteText>
        <AuthErrorState message={error} />
        {stale ? (
          <PrimaryButton title="Tải lại dữ liệu mới nhất" onPress={() => navigation.pop(2)} />
        ) : (
          <>
            <PrimaryButton title="Xác nhận lưu lịch" onPress={onSave} loading={saving} />
            <PrimaryButton title="Quay lại chỉnh sửa" variant="ghost" disabled={saving} onPress={() => navigation.goBack()} />
          </>
        )}
      </Card>
    </ScreenContainer>
  );
}
