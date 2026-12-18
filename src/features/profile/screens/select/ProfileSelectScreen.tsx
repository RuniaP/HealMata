import { useTranslation } from '../../../../i18n/language';
import React, { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, MenuRow, NoteText, PrimaryButton, ScreenContainer, StatusPill } from '../../../../components';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList } from '../../../../types';
import { useAuthStore, useCurrentUser, useProfiles, useSharedProfiles } from '../../../auth';
import { syncSharedProfiles } from '../../../family/services/sharedProfileSync';

type Props = NativeStackScreenProps<AppStackParamList, 'ProfileSelect'>;

/** Chọn hồ sơ (prototype HM-SCR-05 "Bạn đang xem ai?"). */
export function ProfileSelectScreen({ navigation }: Props) {
  const tr = useTranslation();
  const user = useCurrentUser();
  const profiles = useProfiles();
  const shared = useSharedProfiles();
  const setActiveProfile = useAuthStore((s) => s.setActiveProfile);
  const [sharedError, setSharedError] = useState(false);

  // Tải lại các hồ sơ được chia sẻ (quyền có thể đã đổi).
  useFocusEffect(
    useCallback(() => {
      setSharedError(false);
      syncSharedProfiles().catch(() => setSharedError(true));
    }, []),
  );

  const select = (profileId: string) => {
    setActiveProfile(profileId);
    navigation.navigate('MainTabs', { screen: 'Today' });
  };

  return (
    <ScreenContainer profileBar={false} title="Chọn hồ sơ" onBack={() => navigation.goBack()}>
      <Card style={styles.card}>
        <Text style={styles.heading}>{tr('Bạn đang xem ai?')}</Text>
        {profiles.map((p, i) => {
          const active = p.profileId === user?.activeProfileId;
          return (
            <MenuRow
              key={p.profileId}
              icon="person-circle-outline"
              title={i === 0 ? tr('Hồ sơ của tôi') : p.displayName}
              subtitle={i === 0 ? p.displayName : tr('Hồ sơ bạn được chăm sóc hộ')}
              onPress={() => select(p.profileId)}
              trailing={active ? <StatusPill label="Đang xem" /> : <Ionicons name="chevron-forward" size={sizes.icon.md} color={colors.textSecondary} />}
              isLast={i === profiles.length - 1}
            />
          );
        })}
      </Card>
      {shared.length > 0 ? (
        <Card style={styles.card}>
          <Text style={styles.heading}>{tr('Đang được chia sẻ cho bạn')}</Text>
          {shared.map((p, i) => {
            const active = p.profileId === user?.activeProfileId;
            const lost = p.access?.active === false;
            return (
              <MenuRow
                key={p.profileId}
                icon="people-outline"
                title={p.displayName}
                subtitle={tr(lost ? 'Quyền đã thay đổi' : `Hồ sơ được chia sẻ · Người thao tác: ${user?.fullName ?? ''}`)}
                onPress={() => select(p.profileId)}
                trailing={active ? <StatusPill label="Đang xem" /> : <Ionicons name="chevron-forward" size={sizes.icon.md} color={colors.textSecondary} />}
                isLast={i === shared.length - 1}
              />
            );
          })}
        </Card>
      ) : null}
      {sharedError ? <NoteText>{tr('Chưa tải được các hồ sơ được chia sẻ. Hồ sơ của bạn vẫn dùng được.')}</NoteText> : null}
      <PrimaryButton title="+ Tạo hồ sơ mới" variant="secondary" onPress={() => navigation.navigate('ProfileCreate')} />
      <NoteText>{tr('Dữ liệu mỗi hồ sơ có nguồn và quyền riêng. Đổi hồ sơ không chuyển bản nháp sang người khác.')}</NoteText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  heading: { ...typography.heading, color: colors.textPrimary, padding: spacing.md, paddingBottom: spacing.sm },
});
