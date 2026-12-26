// Cibim design tokens — minimal black/white surfaces, one accent.
export const palette = {
  accent: '#0E7C66',
  accentDark: '#2FBF9B',
  danger: '#C0392B',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

// Vazirmatn via @expo-google-fonts/vazirmatn, loaded in App.tsx (no binaries in git).
// If loading fails, fontFamily values below simply fall back to the system font.
export const fontFamily = {
  regular: 'Vazirmatn_400Regular',
  medium: 'Vazirmatn_500Medium',
  bold: 'Vazirmatn_700Bold',
} as const;

export const typography = {
  title: { fontFamily: fontFamily.bold, fontSize: 28, lineHeight: 40 },
  heading: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 30 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 26 },
  bodyMedium: { fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 26 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 20 },
  amount: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 44 },
} as const;

export interface ThemeColors {
  background: string; surface: string; surfaceMuted: string;
  text: string; muted: string; border: string;
  accent: string; onAccent: string; danger: string;
}
export const lightColors: ThemeColors = {
  background: '#FFFFFF', surface: '#FFFFFF', surfaceMuted: '#F5F5F5',
  text: '#0A0A0A', muted: '#6E6E6E', border: '#E8E8E8',
  accent: palette.accent, onAccent: '#FFFFFF', danger: palette.danger,
};
export const darkColors: ThemeColors = {
  background: '#000000', surface: '#111111', surfaceMuted: '#1A1A1A',
  text: '#FFFFFF', muted: '#A3A3A3', border: '#262626',
  accent: palette.accentDark, onAccent: '#000000', danger: '#E57368',
};
export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';
