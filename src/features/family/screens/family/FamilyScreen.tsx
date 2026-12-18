import { useTranslation } from '../../../../i18n/language';
import React, { useCallback } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { Card, GradientButton, MenuRow, NoteText, PrimaryButton, ScreenContainer, SectionHeading, StatusPill } from '../../../../components';
import { useFocusResource } from '../../../../hooks/useFocusResource';
import { colors, sizes, spacing, typography } from '../../../../theme';
import type { AppStackParamList, MainTabParamList } from '../../../../types';
import { useActiveProfile, useSubjectAccess } from '../../../auth';
import { familyService } from '../../services';
import { invitationStatus, toFamilyErrorMessage } from '../../utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Family'>,
  NativeStackScreenProps<AppStackParamList>
>;

/** Gia đình: hồ sơ của mình → HM-SCR-06; hồ sơ được chia sẻ thì việc chia sẻ do chủ hồ sơ quản lý. */
export function FamilyScreen(props: Props) {
  const access = useSubjectAccess();
  return access.isShared ? <SharedFamilyNotice {...props} /> : <OwnFamilyScreen {...props} />;
}

function SharedFamilyNotice({ navigation }: Props) {
  const tr = useTranslation();
  const access = useSubjectAccess();
  return (
    <ScreenContainer edges={['top']} title="Gia đình và kết nối">
      <Card>
        <Text style={styles.title}>{tr('Hồ sơ được chia sẻ')}</Text>
        <NoteText>{tr(`Mời người thân và quản lý chia sẻ do chủ hồ sơ${access.ownerName ? ` (${access.ownerName})` : ''} thực hiện. Quyền của bạn chỉ áp dụng cho hồ sơ này.`)}</NoteText>
        {access.grantId ? <GradientButton title="Xem quyền đang nhận" onPress={() => navigation.navigate('FamilyGrantDetail', { grantId: access.grantId as string })} /> : null}
        <PrimaryButton title="Chọn hồ sơ khác" variant="secondary" onPress={() => navigation.navigate('ProfileSelect')} />
      </Card>
    </ScreenContainer>
  );
}

/** Gia đình và kết nối (prototype HM-SCR-06): mời người thân, đang chia sẻ, lời mời nhận được. */
function OwnFamilyScreen({ navigation }: Props) {
  const tr = useTranslation();
  const profile = useActiveProfile();
  const profileId = profile?.profileId ?? null;
  const loader = useCallback(() => familyService.getOverview(profileId as string), [profileId]);
  const { status, data, error, reload } = useFocusResource(loader, { enabled: !!profileId, mapError: toFamilyErrorMessage });

  const sharing = data && data.outgoingGrants.length > 0;
  const waiting = data && data.outgoingInvitations.length > 0;
  const awaitingConfirm = data?.outgoingInvitations.filter((i) => i.status === 'ACCEPTED') ?? [];

  return (
    <ScreenContainer edges={['top']} title="Gia đình và kết nối">
      <Card>
        <View style={styles.hero}>
          <Image source={images.mascot} style={styles.mascot} resizeMode="contain" />
          <View style={styles.heroText}>
            <Text style={styles.title}>{tr('Chăm sóc cùng người thân')}</Text>
            <Text style={styles.sub}>{tr('Bạn chọn dữ liệu và quyền chia sẻ.')}</Text>
          </View>
        </View>
        <GradientButton title="+ Mời người thân" onPress={() => navigation.navigate('FamilyInvite')} />
      </Card>

      {status === 'loading' && !data ? (
        <Card>
          <ActivityIndicator color={colors.primary} />
        </Card>
      ) : status === 'error' && !data ? (
        <Card>
          <Text style={styles.error}>{tr(error)}</Text>
          <PrimaryButton title="Thử lại" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : data ? (
        <>
          <SectionHeading title="Đang chia sẻ" />
          <Card style={styles.list}>
            <View style={styles.pillWrap}>
              <StatusPill
                label={sharing ? 'Quyền đang hiệu lực' : waiting ? 'Lời mời đang chờ' : 'Chưa chia sẻ'}
                tone={sharing ? 'success' : 'warn'}
              />
            </View>
            {data.outgoingGrants.map((g) => (
              <MenuRow
                key={g.grant_id}
                icon="people-outline"
                title={`${g.counterpart_name}${g.relation ? ` · ${g.relation}` : ''}`}
                subtitle={tr('Xem dữ liệu trong phạm vi đã cấp')}
                onPress={() => navigation.navigate('FamilyGrantDetail', { grantId: g.grant_id })}
              />
            ))}
            {data.outgoingInvitations.map((i) => (
              <MenuRow
                key={i.invitation_id}
                icon="mail-outline"
                title={tr(`Lời mời cho ${i.counterpart_name}`)}
                subtitle={tr(invitationStatus(i).hint)}
                onPress={() => navigation.navigate('FamilyInviteShare', { invitationId: i.invitation_id })}
              />
            ))}
            {!sharing && !waiting ? <Text style={styles.empty}>{tr('Chưa có quyền truy cập sức khỏe nào được chia sẻ.')}</Text> : null}
            {awaitingConfirm.map((i) => (
              <View key={i.invitation_id} style={styles.confirmWrap}>
                <GradientButton title={`Xác nhận đúng người nhận: ${i.counterpart_name}`} onPress={() => navigation.navigate('FamilyConfirmRecipient', { invitationId: i.invitation_id })} />
              </View>
            ))}
          </Card>

          <SectionHeading title="Lời mời nhận được" />
          {data.incomingInvitations.length > 0 ? (
            <Card style={styles.list}>
              {data.incomingInvitations.map((i, idx) => (
                <MenuRow
                  key={i.invitation_id}
                  icon="mail-outline"
                  title={tr(`${i.counterpart_name} chia sẻ cho bạn`)}
                  subtitle={tr(invitationStatus(i).hint)}
                  onPress={() => navigation.navigate('FamilyInvitationReceived', { invitationId: i.invitation_id })}
                  isLast={idx === data.incomingInvitations.length - 1}
                />
              ))}
            </Card>
          ) : (
            <NoteText>{tr('Chưa có lời mời nào gửi tới bạn.')}</NoteText>
          )}

          {data.incomingGrants.length > 0 ? (
            <>
              <SectionHeading title="Đang được chia sẻ cho bạn" />
              <Card style={styles.list}>
                {data.incomingGrants.map((g, idx) => (
                  <MenuRow
                    key={g.grant_id}
                    icon="eye-outline"
                    title={g.profile_name}
                    subtitle={tr('Dữ liệu trong phạm vi được cấp')}
                    onPress={() => navigation.navigate('FamilyGrantDetail', { grantId: g.grant_id })}
                    isLast={idx === data.incomingGrants.length - 1}
                  />
                ))}
              </Card>
            </>
          ) : null}
        </>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.smMd, marginBottom: spacing.md },
  mascot: { width: sizes.mascot.small.width, height: sizes.mascot.small.height },
  heroText: { flex: 1 },
  title: { ...typography.heading, color: colors.textPrimary },
  sub: { ...typography.lead, color: colors.textSecondary },
  list: { padding: 0, overflow: 'hidden' },
  pillWrap: { padding: spacing.md, paddingBottom: spacing.sm },
  empty: { ...typography.body, color: colors.textSecondary, padding: spacing.md },
  confirmWrap: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  error: { ...typography.fieldError, color: colors.error, marginBottom: spacing.smMd },
});
