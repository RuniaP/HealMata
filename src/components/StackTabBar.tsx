import React, { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import type { AppStackParamList, MainTabParamList } from '../types';
import { AppTabBar } from './AppTabBar';

/** Thanh tab hiện ở màn phụ (màn nằm trong AppStack, trên MainTabs). */
export function StackTabBar({ tab }: { tab: keyof MainTabParamList }) {
  const navigation = useNavigation<NavigationProp<AppStackParamList>>();
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboard) return null;
  return <AppTabBar activeRoute={tab} onSelect={(name) => navigation.navigate('MainTabs', { screen: name })} />;
}
