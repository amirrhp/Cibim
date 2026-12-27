// Cibim tokens — warm paper, ink, one deep-teal accent. Hairlines, whitespace.
export const palette = { accent:'#0B6B57', accentDark:'#35C4A0', danger:'#B3261E', white:'#FFFFFF', black:'#000000' } as const;
export const spacing = { xs:4, sm:8, md:16, lg:24, xl:32, xxl:48 } as const;
export const radius = { sm:10, md:16, lg:24, xl:28, pill:999 } as const;
export const fontFamily = { regular:'Vazirmatn_400Regular', medium:'Vazirmatn_500Medium', bold:'Vazirmatn_700Bold' } as const;
export const typography = {
  display:{fontFamily:fontFamily.bold,fontSize:40,lineHeight:56},
  title:{fontFamily:fontFamily.bold,fontSize:30,lineHeight:42},
  heading:{fontFamily:fontFamily.bold,fontSize:19,lineHeight:28},
  body:{fontFamily:fontFamily.regular,fontSize:16,lineHeight:26},
  bodyMedium:{fontFamily:fontFamily.medium,fontSize:16,lineHeight:26},
  caption:{fontFamily:fontFamily.regular,fontSize:13,lineHeight:20},
  label:{fontFamily:fontFamily.medium,fontSize:13,lineHeight:20},
  amount:{fontFamily:fontFamily.bold,fontSize:38,lineHeight:52},
} as const;
export interface ThemeColors { background:string; surface:string; surfaceMuted:string; text:string; muted:string; border:string; accent:string; onAccent:string; danger:string; accentSoft:string; }
export const lightColors: ThemeColors = { background:'#FAFAF7', surface:'#FFFFFF', surfaceMuted:'#F1F1EC', text:'#161613', muted:'#73736B', border:'#E7E7DF', accent:palette.accent, onAccent:'#FFFFFF', danger:palette.danger, accentSoft:'#E3F0EB' };
export const darkColors: ThemeColors = { background:'#0E0E0D', surface:'#171716', surfaceMuted:'#201F1E', text:'#F5F5F0', muted:'#A3A39A', border:'#2A2A27', accent:palette.accentDark, onAccent:'#06231B', danger:'#E57368', accentSoft:'#12332A' };
export type ThemePreference='light'|'dark'|'auto'; export type ResolvedTheme='light'|'dark';
