import { useTranslation } from '../../../../i18n/language';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, PrimaryButton, ScreenContainer } from '../../../../components';
import { TIMEZONES } from '../../../../constants';
import { colors, radius, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { AuthErrorState } from '../../components';
import { useAuthForm } from '../../hooks';
import { useAuthStore } from '../../stores';
import { validateName } from '../../validations';

type Props = NativeStackScreenProps<AppStackParamList, 'FirstSetup'>;
const FIELDS = ['name'] as const;


export function FirstSetupScreen({ navigation }: Props) {
  const tr = useTranslation();
  const currentUser = useAuthStore((s) => s.currentUser);
  const createProfile = useAuthStore((s) => s.createProfile);
  const [name, setName] = useState(currentUser?.fullName ?? '');
  const [timezone, setTimezone] = useState<string>(TIMEZONES[0].value);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const form = useAuthForm(FIELDS);

  const onSubmit = async () => {
    if (submitting) return;
    setApiError(null);
    if (!form.applyErrors({ name: validateName(name) })) return;
    setSubmitting(true);
    // POST /profiles: tạo hồ sơ của mình với tên hiển thị và múi giờ (s03).
    const error = await createProfile({ display_name: name.trim(), timezone });
    setSubmitting(false);
    if (error) return setApiError(error);
    navigation.replace('MainTabs');
  };

  return (
    <ScreenContainer title="Thiết lập hồ sơ">
      <Card>
        <Text style={styles.heading}>{tr('Để HealMata gọi đúng tên bạn')}</Text>
        <AuthInput label="Tên hiển thị" value={name} {...form.field('name', setName)} />
        <Text style={styles.label}>{tr('Múi giờ chăm sóc')}</Text>
        <View style={styles.choices}>
          {TIMEZONES.map((tz) => (
            <Pressable
              key={tz.value}
              onPress={() => setTimezone(tz.value)}
              style={[styles.choice, timezone === tz.value && styles.choiceSelected]}
            >
              <Text style={[styles.choiceText, timezone === tz.value && styles.choiceTextSelected]}>{tr(tz.label)}</Text>
            </Pressable>
          ))}
        </View>
        <AuthErrorState message={apiError} />
        <PrimaryButton title="Lưu và tiếp tục" onPress={onSubmit} loading={submitting} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textLabel, marginBottom: spacing.sm },
  choices: { gap: spacing.sm, marginBottom: spacing.md },
  choice: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    padding: spacing.smMd,
  },
  choiceSelected: { backgroundColor: colors.mint, borderColor: colors.primary },
  choiceText: { ...typography.body, color: colors.textPrimary },
  choiceTextSelected: { color: colors.primaryDark },
});
