import { useTranslation } from '../i18n/language';
import React, { forwardRef, useState } from 'react';
import { Pressable, TextInput, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, sizes } from '../theme';
import { AuthInput } from './AuthInput';

type Props = Omit<TextInputProps, 'secureTextEntry'> & { label: string; error?: string | null };

export const PasswordInput = forwardRef<TextInput, Props>(function PasswordInput(props, ref) {
  const tr = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <AuthInput
      {...props}
      ref={ref}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      right={
        <Pressable
          accessibilityLabel={tr(visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu')}
          hitSlop={12}
          onPress={() => setVisible((v) => !v)}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={sizes.icon.md} color={colors.textSecondary} />
        </Pressable>
      }
    />
  );
});
