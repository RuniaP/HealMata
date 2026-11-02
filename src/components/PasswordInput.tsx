import React, { useState } from 'react';
import { Pressable, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, sizes } from '../theme';
import { AuthInput } from './AuthInput';

type Props = Omit<TextInputProps, 'secureTextEntry'> & { label: string; error?: string | null };

export function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <AuthInput
      {...props}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      right={
        <Pressable
          accessibilityLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          hitSlop={8}
          onPress={() => setVisible((v) => !v)}
        >
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={sizes.icon.md} color={colors.textSecondary} />
        </Pressable>
      }
    />
  );
}
