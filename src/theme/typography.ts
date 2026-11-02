// Prototype chỉ dùng Lato Regular (400) và Bold (700).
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
  hero: { fontFamily: fontFamilies.bold, fontSize: 25, lineHeight: 32 },
  heading: { fontFamily: fontFamilies.bold, fontSize: 22, lineHeight: 28 },
  title: { fontFamily: fontFamilies.bold, fontSize: 21, lineHeight: 26 },
  subtitle: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fontFamilies.regular, fontSize: 14, lineHeight: 21 },
  lead: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 20 },
  button: { fontFamily: fontFamilies.bold, fontSize: 13, lineHeight: 18 },
  socialButton: { fontFamily: fontFamilies.bold, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fontFamilies.regular, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: fontFamilies.regular, fontSize: 11, lineHeight: 16 },
  helper: { fontFamily: fontFamilies.regular, fontSize: 11, lineHeight: 16 },
  tabLabel: { fontFamily: fontFamilies.regular, fontSize: 10, lineHeight: 12 },
} as const;
