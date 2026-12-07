import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { colors, sizes, spacing, typography } from '../theme';
import type { AppStackParamList } from '../types';
// Nhap truc tiep tu tep (khong qua index cua feature auth) de ScreenContainer dung duoc ma khong tao vong phu thuoc.
import { useActiveProfile, useCurrentUser } from '../features/auth/stores/authSelectors';
import { NoteText } from './NoteText';

/**
 * Thanh "Đổi hồ sơ" (prototype): tên hồ sơ đang xem và người thao tác. ScreenContainer hiện thanh này MẶC ĐỊNH ở mọi màn
 * (như nút quay lại); màn không nên hiện thì truyền profileBar={false}. Chưa đăng nhập hoặc chưa có hồ sơ thì không hiện gì.
 * Khi đang xem hồ sơ không phải của chính mình thì hiện thêm dòng lưu ý.
 */
export function ProfileSwitchBar() {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const user = useCurrentUser();
  const profile = useActiveProfile();
  if (!profile || !user) return null;
  const isOwn = user.profiles[0]?.profileId === profile.profileId;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Đang xem hồ sơ ${profile.displayName}. Đổi hồ sơ`}
        onPress={() => navigation.navigate('ProfileSelect')}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.text}>
          <Text style={styles.name}>{profile.displayName}</Text>
          <Text style={styles.sub}>Đổi hồ sơ · {user.fullName}</Text>
        </View>
        <Ionicons name="chevron-forward" size={sizes.icon.sm} color={colors.textSecondary} />
      </Pressable>
      {!isOwn ? <NoteText>Bạn đang xem dữ liệu của hồ sơ này. Người thao tác: {user.fullName}.</NoteText> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingVertical: spacing.sm },
  pressed: { opacity: 0.7 },
  text: { flex: 1 },
  name: { ...typography.subtitle, color: colors.textPrimary },
  sub: { ...typography.label, color: colors.textSecondary },
});
