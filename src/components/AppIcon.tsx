import React from 'react';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export type AppIconName = keyof typeof Ionicons.glyphMap | 'pill';

type Props = { name: AppIconName; size: number; color: string };

/** Icon dùng chung. "pill" (viên thuốc, giống prototype) lấy từ MaterialCommunityIcons, còn lại từ Ionicons. */
export function AppIcon({ name, size, color }: Props) {
  if (name === 'pill') return <MaterialCommunityIcons name="pill" size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}
