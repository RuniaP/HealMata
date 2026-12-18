import { useTranslation } from '../../../../i18n/language';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, HelpHeaderButton, NoteText, PrimaryButton, ScreenContainer, SummaryList } from '../../../../components';
import { createIdempotencyKey } from '../../../../services/apiClient';
import { colors } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { dateInZone, formatTimeInZone, zonedDateTimeToIso } from '../../../../utils/dateTime';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { useActiveProfile } from '../../../auth';
import { validateTime } from '../../../medication/utils/medicationValidators';
import { healthService } from '../../services';
import type { HealthMetric, HealthRecordDto } from '../../types';
import { metricMeta, normalizeMeasureValue, toHealthErrorMessage, validateMeasureValue, validateReason } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthAmend'>;
const FIELDS = ['value', 'time', 'reason'] as const;

/** Hiệu chỉnh số đo (prototype HM-SCR-29 edit): tạo phiên bản mới, giữ bản gốc. */
export function HealthAmendScreen({ navigation, route }: Props) {
  const tr = useTranslation();
  const { recordId } = route.params;
  const profile = useActiveProfile();
  const tz = profile?.timezone ?? 'Asia/Ho_Chi_Minh';
  const [record, setRecord] = useState<HealthRecordDto | null>(null);
  const [value, setValue] = useState('');
  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);
  const keyRef = useRef<{ sig: string; key: string }>({ sig: '', key: '' });

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    healthService
      .getRecord(profile.profileId, recordId)
      .then((r) => {
        if (cancelled) return;
        setRecord(r);
        setValue(r.value);
        setTime(formatTimeInZone(r.measured_at, tz));
      })
      .catch((e) => !cancelled && setLoadError(toHealthErrorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [profile, recordId, tz]);

  const onSave = async () => {
    if (saving || !record || !profile) return;
    setError(null);
    const metric = record.metric as HealthMetric;
    const valid = form.applyErrors({ value: validateMeasureValue(metric, value), time: validateTime(time), reason: validateReason(reason) });
    if (!valid) return;
    const body = {
      expected_version: record.version,
      value: normalizeMeasureValue(metric, value),
      measured_at: zonedDateTimeToIso(dateInZone(record.measured_at, tz), time.trim(), tz),
      reason: reason.trim(),
    };
    const sig = JSON.stringify(body);
    if (keyRef.current.sig !== sig) keyRef.current = { sig, key: createIdempotencyKey() };
    setSaving(true);
    try {
      await healthService.amendRecord(profile.profileId, record.record_id, body, keyRef.current.key);
      navigation.goBack(); // về chi tiết (tự tải lại khi focus)
    } catch (e) {
      setError(toHealthErrorMessage(e, true));
      setSaving(false);
    }
  };

  const meta = record && record.kind === 'MEASUREMENT' ? metricMeta(record.metric as HealthMetric) : null;

  return (
    <ScreenContainer tab="Health" title="Hiệu chỉnh số đo" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      {!record && !loadError ? <ActivityIndicator color={colors.primary} /> : null}
      <AuthErrorState message={loadError} />
      {record && meta ? (
        <Card>
          <NoteText>{tr('Bản gốc được giữ lại. Hiệu chỉnh tạo thêm một phiên bản mới.')}</NoteText>
          <SummaryList rows={[['Dữ liệu trước', `${record.value} ${meta.unit}`], ['Phiên bản hiện tại', `v${record.version}`]]} />
          <AuthInput label={`Giá trị mới (${meta.unit})`} value={value} {...form.field('value', setValue)} keyboardType="numbers-and-punctuation" editable={!saving} />
          <AuthInput label="Thời điểm đo (HH:mm)" value={time} {...form.field('time', setTime)} keyboardType="numbers-and-punctuation" maxLength={5} editable={!saving} />
          <AuthInput label="Lý do sửa" value={reason} {...form.field('reason', setReason)} editable={!saving} />
          <AuthErrorState message={error} />
          <PrimaryButton title="Lưu hiệu chỉnh" onPress={onSave} loading={saving} />
        </Card>
      ) : null}
    </ScreenContainer>
  );
}
