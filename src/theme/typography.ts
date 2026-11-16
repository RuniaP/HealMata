// Cỡ chữ theo prototype v1.2 (body 16, nút 16, nhãn 14). Chỉ dùng Lato Regular và Bold.
// Font phải được load bằng useFonts trong src/app/App.tsx.
export const fontFamilies = {
  regular: 'Lato_400Regular',
  bold: 'Lato_700Bold',
} as const;

export const fontWeights = {
  regular: '400',
  bold: '700',
} as const;

export const typography = {
  fontFamily: fontFamilies.regular,
  hero: { fontFamily: fontFamilies.bold, fontSize: 24, lineHeight: 32 },
  heading: { fontFamily: fontFamilies.bold, fontSize: 22, lineHeight: 31 },
  title: { fontFamily: fontFamilies.bold, fontSize: 18, lineHeight: 24 },
  subtitle: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 26 },
  lead: { fontFamily: fontFamilies.regular, fontSize: 14, lineHeight: 22 },
  button: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 23 },
  socialButton: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fontFamilies.regular, fontSize: 14, lineHeight: 21 },
  fieldError: { fontFamily: fontFamilies.regular, fontSize: 14, lineHeight: 22 },
  caption: { fontFamily: fontFamilies.regular, fontSize: 12, lineHeight: 18 },
  helper: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 19 },
  tabLabel: { fontFamily: fontFamilies.regular, fontSize: 11, lineHeight: 14 },
} as const;
