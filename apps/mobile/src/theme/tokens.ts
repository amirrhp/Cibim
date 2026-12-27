// Cibim Liquid Glass tokens — Stitch v2 (approved by Emir 2026-12-27):
// ambient navy/crimson/gold aurora, translucent glass, specular rim light.
export const palette = { accent:'#E3B341', navy:'#102A5C', navyDeep:'#081A3D', crimson:'#B01E32', gold:'#D9A441', goldBright:'#E3B341', danger:'#FF8A80', income:'#4ADE80', white:'#FFFFFF', black:'#000000' } as const;
export const spacing = { xs:4, sm:8, md:16, lg:24, xl:32, xxl:48 } as const;
export const radius = { sm:12, md:18, lg:28, xl:36, pill:999 } as const;
export const fontFamily = { regular:'Vazirmatn_400Regular', medium:'Vazirmatn_500Medium', bold:'Vazirmatn_700Bold' } as const;
export const typography = {
  display:{fontFamily:fontFamily.bold,fontSize:40,lineHeight:58},
  title:{fontFamily:fontFamily.bold,fontSize:30,lineHeight:42},
  heading:{fontFamily:fontFamily.bold,fontSize:19,lineHeight:28},
  body:{fontFamily:fontFamily.regular,fontSize:16,lineHeight:26},
  bodyMedium:{fontFamily:fontFamily.medium,fontSize:16,lineHeight:26},
  caption:{fontFamily:fontFamily.regular,fontSize:13,lineHeight:20},
  label:{fontFamily:fontFamily.medium,fontSize:13,lineHeight:20},
  amount:{fontFamily:fontFamily.bold,fontSize:38,lineHeight:54},
} as const;
export interface ThemeColors {
  background:string; surface:string; surfaceMuted:string; text:string; muted:string;
  border:string; accent:string; onAccent:string; danger:string; accentSoft:string;
  glass:string; glassStrong:string; glassBorder:string; specular:string; input:string;
  aurora:[string,string,string,string]; blurTint:'dark'|'light'; income:string;
}
export const darkColors: ThemeColors = {
  background:'#081A3D', surface:'rgba(16,42,92,0.55)', surfaceMuted:'rgba(255,255,255,0.10)',
  text:'#FFFFFF', muted:'rgba(255,255,255,0.72)', border:'rgba(255,255,255,0.22)',
  accent:palette.goldBright, onAccent:'#102A5C', danger:palette.danger, accentSoft:'rgba(227,179,65,0.18)',
  glass:'rgba(20,44,96,0.42)', glassStrong:'rgba(16,42,92,0.62)', glassBorder:'rgba(255,255,255,0.28)',
  specular:'rgba(255,255,255,0.55)', input:'rgba(255,255,255,0.12)',
  aurora:['#3A2A10','#5C1020','#102A5C','#081A3D'], blurTint:'dark', income:palette.income,
};
export const lightColors: ThemeColors = {
  background:'#102A5C', surface:'rgba(16,42,92,0.45)', surfaceMuted:'rgba(255,255,255,0.12)',
  text:'#FFFFFF', muted:'rgba(255,255,255,0.78)', border:'rgba(255,255,255,0.30)',
  accent:palette.goldBright, onAccent:'#102A5C', danger:'#FFB4A8', accentSoft:'rgba(227,179,65,0.22)',
  glass:'rgba(16,42,92,0.40)', glassStrong:'rgba(16,42,92,0.55)', glassBorder:'rgba(255,255,255,0.38)',
  specular:'rgba(255,255,255,0.65)', input:'rgba(255,255,255,0.18)',
  aurora:['#6B5216','#7A1626','#1B3A75','#0D2350'], blurTint:'dark', income:'#7CF2A8',
};
export type ThemePreference='light'|'dark'|'auto'; export type ResolvedTheme='light'|'dark';
