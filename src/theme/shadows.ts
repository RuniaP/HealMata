import { Platform, type ViewStyle } from 'react-native';
import { colors } from './colors';

const makeShadow = (opacity: number, offsetY: number, radius: number, elevation: number): ViewStyle => ({
  shadowColor: colors.shadow,
  shadowOffset: { width: 0, height: offsetY },
  shadowOpacity: Platform.OS === 'ios' ? opacity : 0,
  shadowRadius: radius,
  elevation: Platform.OS === 'android' ? elevation : 0,
});

export const shadows = {
  card: makeShadow(0.05, 4, 18, 2),
  popup: makeShadow(0.1, -6, 40, 8),
  floatingButton: makeShadow(0.125, 4, 20, 4),
} as const;
