import { Pressable, Text, StyleSheet } from 'react-native';
import { colors, radius, sizes, typography } from '../theme';

type Props = { title: string; onPress: () => void; disabled?: boolean };

export function PrimaryButton({ title, onPress, disabled }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled]}
    >
      <Text style={[styles.text, disabled && styles.textDisabled]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: sizes.button.primaryHeight,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  disabled: { backgroundColor: colors.surfaceDisabled },
  text: { ...typography.button, color: colors.onPrimary },
  textDisabled: { color: colors.textDisabled },
});