import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors, safeArea, spacing } from '../theme';
import { ScreenHeader } from './ScreenHeader';

type Props = {
  children: React.ReactNode;
  title?: string;
  onBack?: () => void;
  scroll?: boolean;
  /** Màn trong bottom tab chỉ cần safe area phía trên. */
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
};

export function ScreenContainer({
  children,
  title,
  onBack,
  scroll = true,
  edges = ['top', 'bottom'],
  contentStyle,
}: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {title || onBack ? <ScreenHeader title={title} onBack={onBack} /> : null}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.flex, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: safeArea.authContentPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
