import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, ChoiceChips, NoteText, PrimaryButton, ScreenContainer } from '../../../../components';
import { TIMEZONES } from '../../../../constants';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../../auth/components';
import { useAuthForm } from '../../../auth/hooks';
import { useAuthStore } from '../../../auth';
import { validateName } from '../../../auth/validations';

type Props = NativeStackScreenProps<AppStackParamList, 'ProfileCreate'>;
const FIELDS = ['name'] as const;

/** Tạo thêm hồ sơ (POST /profiles). */
export function ProfileCreateScreen({ navigation }: Props) {
  const tr = useTranslation();
  const createProfile = useAuthStore((s) => s.createProfile);
  const [name, setName] = useState('');
  const [timezone, setTimezone] = useState<string>(TIMEZONES[0].value);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);

  const onSubmit = async () => {
    if (submitting) return;
    setApiError(null);
    if (!form.applyErrors({ name: validateName(name) })) return;
    setSubmitting(true);
    const error = await createProfile({ display_name: name.trim(), timezone });
    setSubmitting(false);
    if (error) return setApiError(error);
    navigation.goBack(); // về danh sách hồ sơ, hồ sơ mới đã nằm trong danh sách
  };

  return (
    <ScreenContainer profileBar={false} title="Tạo hồ sơ mới" onBack={() => navigation.goBack()}>
      <Card>
        <NoteText>{tr('Hồ sơ mới có lịch thuốc và dữ liệu riêng, tách biệt với các hồ sơ khác.')}</NoteText>
        <AuthInput label="Tên hiển thị" value={name} {...form.field('name', setName)} editable={!submitting} />
        <ChoiceChips
          label="Múi giờ chăm sóc"
          options={TIMEZONES.map((t) => ({ value: t.value as string, label: t.label }))}
          value={timezone}
          onChange={setTimezone}
          disabled={submitting}
        />
        <AuthErrorState message={apiError} />
        <PrimaryButton title="Tạo hồ sơ" onPress={onSubmit} loading={submitting} />
      </Card>
    </ScreenContainer>
  );
}
