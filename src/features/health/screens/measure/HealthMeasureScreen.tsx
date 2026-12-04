import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, HelpHeaderButton, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useAuthForm } from '../../../auth/hooks';
import { ProfileSwitchBar } from '../../../profile';
import { validateTime } from '../../../medication/utils/medicationValidators';
import type { HealthMetric, HealthSource } from '../../types';
import { METRICS, SOURCES, metricMeta, validateMeasureValue } from '../../utils';

type Props = NativeStackScreenProps<AppStackParamList, 'HealthMeasure'>;
const FIELDS = ['value', 'time'] as const;
const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Nhập số đo (prototype HM-SCR-15 measure). Đơn vị tự khớp với chỉ số nên không thể chọn sai đơn vị. */
export function HealthMeasureScreen({ navigation }: Props) {
  const [metric, setMetric] = useState<HealthMetric>('BLOOD_PRESSURE');
  const [value, setValue] = useState('');
  const [time, setTime] = useState(nowTime);
  const [source, setSource] = useState<HealthSource>('SELF_ENTRY');
  const form = useAuthForm(FIELDS);
  const meta = metricMeta(metric);

  const onSubmit = () => {
    const valid = form.applyErrors({ value: validateMeasureValue(metric, value), time: validateTime(time) });
    if (!valid) return;
    navigation.navigate('HealthReview', { draft: { metric, value, time: time.trim(), source } });
  };

  return (
    <ScreenContainer tab="Health" title="Nhập số đo" onBack={() => navigation.goBack()} headerRight={<HelpHeaderButton />}>
      <ProfileSwitchBar />
      <Card>
        <Text style={styles.title}>Số đo bạn đã có</Text>
        <ChoiceChips
          label="Chỉ số"
          options={METRICS.map((m) => ({ value: m.value, label: m.label }))}
          value={metric}
          onChange={(m) => {
            setMetric(m);
            form.clearError('value');
          }}
        />
        <AuthInput
          label={`Giá trị (${meta.hint}) · đơn vị ${meta.unit}`}
          value={value}
          {...form.field('value', setValue)}
          keyboardType="numbers-and-punctuation"
        />
        <AuthInput label="Thời điểm đo (HH:mm)" value={time} {...form.field('time', setTime)} keyboardType="numbers-and-punctuation" maxLength={5} />
        <ChoiceChips label="Nguồn dữ liệu" options={SOURCES} value={source} onChange={setSource} />
        <PrimaryButton title="Xem lại dữ liệu" onPress={onSubmit} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ title: { ...typography.heading, color: colors.textPrimary, marginBottom: spacing.md } });
