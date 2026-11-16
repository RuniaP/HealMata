import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useAuthStore, useCurrentUser, useProfiles } from '../../../auth';

type Props = NativeStackScreenProps<AppStackParamList, 'ProfileSelect'>;

/** Chọn hồ sơ (prototype HM-SCR-05 "Bạn đang xem ai?"). Chọn xong quay về Hôm nay của hồ sơ đó. */
export function ProfileSelectScreen({ navigation }: Props) {
  const user = useCurrentUser();
  const profiles = useProfiles();
  const setActiveProfile = useAuthStore((s) => s.setActiveProfile);

  const select = (profileId: string) => {
    setActiveProfile(profileId);
    navigation.navigate('MainTabs', { screen: 'Today' });
  };

  return (
    <ScreenContainer title="Chọn hồ sơ" onBack={() => navigation.goBack()}>
      <Card style={styles.card}>
        <Text style={styles.heading}>Bạn đang xem ai?</Text>
        {profiles.map((p, i) => {
          const active = p.profileId === user?.activeProfileId;
          return (
            <MenuRow
              key={p.profileId}
              icon="person-circle-outline"
              title={i === 0 ? 'Hồ sơ của tôi' : p.displayName}
              subtitle={i === 0 ? p.displayName : 'Hồ sơ bạn được chăm sóc hộ'}
              onPress={() => select(p.profileId)}
              trailing={active ? <StatusPill label="Đang xem" /> : <Ionicons name="chevron-forward" size={sizes.icon.md} color={colors.textSecondary} />}
              isLast={i === profiles.length - 1}
            />
          );
        })}
      </Card>
      <PrimaryButton title="+ Tạo hồ sơ mới" variant="secondary" onPress={() => navigation.navigate('ProfileCreate')} />
      <NoteText>Dữ liệu mỗi hồ sơ có nguồn và quyền riêng. Đổi hồ sơ không chuyển bản nháp sang người khác.</NoteText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  heading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
});
