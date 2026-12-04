import React, { useRef, useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, HelpHeaderButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { ProfileSwitchBar } from '../../../profile';
import { createIdempotencyKey } from '../../../../services/apiClient';
import type { AppStackParamList } from '../../../../types';
import { todayDateString, zonedDateTimeToIso } from '../../../../utils/dateTime';
import { AuthErrorState } from '../../../auth/components';
import { queuedWrite } from '../../../sync/services/queuedWrite';
import { useActiveProfile, useCurrentUser, useSubjectAccess } from '../../../auth';
import { healthService } from '../../services';
import { metricMeta, normalizeMeasureValue, sourceLabel, toHealthErrorMessage } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthReview'>;

/** Xem lại số đo trước khi lưu (prototype HM-SCR-15 review). Cùng một ý định dùng lại cùng Idempotency-Key khi bấm lại. */
export function HealthReviewScreen({ navigation, route }: Props) {
  const { draft } = route.params;
  const profile = useActiveProfile();
  const access = useSubjectAccess();
  const user = useCurrentUser();
  const meta = metricMeta(draft.metric);
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const key = useRef(createIdempotencyKey());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = normalizeMeasureValue(draft.metric, draft.value);

  const onSave = async () => {
    if (saving || !profile) return;
    setSaving(true);
    setError(null);
    try {
      const request = {
        kind: 'MEASUREMENT' as const,
        metric: draft.metric,
        value,
        unit: meta.unit,
        measured_at: zonedDateTimeToIso(todayDateString(), draft.time, tz),
        source: draft.source,
      };
      const send = () => healthService.createRecord(profile.profileId, request, key.current);
      // Hồ sơ của mình: mất mạng thì lưu trên máy chờ đồng bộ; hồ sơ được chia sẻ (nhập hộ) gửi trực tiếp.
      if (access.isShared) {
        await send();
        navigation.navigate('MainTabs', { screen: 'Health' }); // về Lịch sử sức khỏe (tự tải lại khi focus)
      } else {
        const r = await queuedWrite({ id: key.current, profileId: profile.profileId, kind: 'HEALTH_RECORD', dedupeKey: `health:${key.current}`, payload: { request } }, send);
        if (r.status === 'QUEUED') navigation.navigate('Sync'); // đã lưu trên máy, xem thao tác chờ gửi
        else navigation.navigate('MainTabs', { screen: 'Health' });
      }
    } catch (e) {
      setError(toHealthErrorMessage(e, true));
      setSaving(false);
    }
  };

  return (
    <ScreenContainer tab="Health" title="Xem lại dữ liệu" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />
      <Card>
        <NoteText>Chỉ lưu sau khi bạn xác nhận. Đây là thông tin bạn tự nhập.</NoteText>
        <SummaryList
          rows={[
            ['Dữ liệu của', profile?.displayName ?? ''],
            ['Loại', meta.label],
            ['Giá trị', `${value} ${meta.unit}`],
            ['Thời điểm', draft.time],
            ['Nguồn', sourceLabel(draft.source)],
            ['Người thao tác', user?.fullName ?? ''],
          ]}
        />
        <AuthErrorState message={error} />
        <PrimaryButton title="Xác nhận lưu" onPress={onSave} loading={saving} />
        <PrimaryButton title="Quay lại" variant="ghost" disabled={saving} onPress={() => navigation.goBack()} />
      </Card>
    </ScreenContainer>
  );
}
