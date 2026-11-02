import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthInput, Card, PrimaryButton, ScreenContainer } from '../../../../components';
import { colors, radius, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useAuthStore } from '../../stores';
import { validateName } from '../../validations';

type Props = NativeStackScreenProps<AppStackParamList, 'FirstSetup'>;

const TIMEZONES = [
  { value: 'Asia/Ho_Chi_Minh', label: 'Việt Nam · UTC+07:00' },
  { value: 'Asia/Singapore', label: 'Singapore · UTC+08:00' },
];

export function FirstSetupScreen({ navigation }: Props) {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const setFirstSetupCompleted = useAuthStore((s) => s.setFirstSetupCompleted);
  const [name, setName] = useState(profile.name);
  const [timezone, setTimezone] = useState(profile.timezone);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = () => {
    const err = validateName(name);
    setError(err);
    if (err) return;
    setProfile({ name: name.trim(), timezone });
    setFirstSetupCompleted(true);
    navigation.replace('MainTabs');
  };

  return (
    <ScreenContainer title="Thiết lập hồ sơ">
      <Card>
        <Text style={styles.heading}>Để HealMata gọi đúng tên bạn</Text>
        <AuthInput label="Tên hiển thị" value={name} onChangeText={setName} error={error} />
        <Text style={styles.label}>Múi giờ chăm sóc</Text>
        <View style={styles.choices}>
          {TIMEZONES.map((tz) => (
            <Pressable
              key={tz.value}
              onPress={() => setTimezone(tz.value)}
              style={[styles.choice, timezone === tz.value && styles.choiceSelected]}
            >
              <Text style={[styles.choiceText, timezone === tz.value && styles.choiceTextSelected]}>{tz.label}</Text>
            </Pressable>
          ))}
        </View>
        <PrimaryButton title="Lưu và tiếp tục" onPress={onSubmit} />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { ...typography.subtitle, color: colors.textPrimary, marginBottom: spacing.md },
  label: { ...typography.label, color: colors.textSecondary, marginBottom: spacing.sm },
  choices: { gap: spacing.sm, marginBottom: spacing.md },
  choice: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
    padding: spacing.smMd,
  },
  choiceSelected: { backgroundColor: colors.mint, borderColor: colors.primary },
  choiceText: { ...typography.lead, color: colors.textPrimary },
  choiceTextSelected: { color: colors.primaryDark },
});
