import { useTranslation } from '../../../../i18n/language';
import { LanguageButton } from '../../../../components/LanguageButton';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { images } from '../../../../assets';
import { GradientBackground, PrimaryButton } from '../../../../components';
import { colors, fontFamilies, safeArea, sizes, spacing, typography } from '../../../../theme';
import type { AuthStackParamList } from '../../../../types';
import { useDeletionRequestStore } from '../../../account/stores/deletionRequestStore';
import { WELCOME_TEXT } from './welcomeTexts';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

/** Welcome (Figma "Welcome screen 2"): Login → LoginScreen, "Register now!" → SignUpScreen. */
export function WelcomeScreen({ navigation }: Props) {
  const tr = useTranslation();
  const deletionRequest = useDeletionRequestStore((s) => s.request);
  return (
    <GradientBackground variant="welcome">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={{ alignSelf: 'flex-end', marginTop: spacing.sm }}><LanguageButton /></View>
        <View style={styles.hero}>
          <Image source={images.logoMark} style={styles.mark} resizeMode="contain" />
          <Text style={styles.title}>{tr(WELCOME_TEXT.title)}</Text>
          <Text style={styles.subtitle}>{tr(WELCOME_TEXT.subtitle)}</Text>
        </View>

        <View style={styles.actions}>
          {deletionRequest ? (
            <Text style={[styles.footer, styles.banner]}>
              {tr('Yêu cầu xóa tài khoản')} {deletionRequest.requestId} {tr('đã được tiếp nhận.')}{' '}
              <Text accessibilityRole="link" style={styles.link} onPress={() => navigation.navigate('DeletionStatus')}>
                {tr('Xem tiến độ')}
              </Text>
            </Text>
          ) : null}
          <PrimaryButton
            title={WELCOME_TEXT.login}
            icon="person-circle-outline"
            variant="brand"
            onPress={() => navigation.navigate('Login')}
          />
          <Text style={styles.footer}>
            {tr(WELCOME_TEXT.noAccount)}{' '}
            <Text accessibilityRole="link" style={styles.link} onPress={() => navigation.navigate('SignUp')}>
              {tr(WELCOME_TEXT.register)}
            </Text>
          </Text>
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: safeArea.horizontalScreenPadding },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
  mark: { width: sizes.logoMark.width, height: sizes.logoMark.height, marginBottom: spacing.lg },
  title: { ...typography.hero, fontSize: 24, lineHeight: 31, color: colors.welcomeTitle, textAlign: 'center', marginBottom: spacing.smMd },
  subtitle: { ...typography.body, fontSize: 15, lineHeight: 23, color: colors.welcomeBody, textAlign: 'center' },
  actions: { paddingBottom: spacing.lg },
  banner: { marginTop: 0, marginBottom: spacing.md },
  footer: { ...typography.label, color: colors.welcomeBody, textAlign: 'center', marginTop: spacing.md },
  link: { fontFamily: fontFamilies.bold, color: colors.welcomeTitle, textDecorationLine: 'underline' },
});
