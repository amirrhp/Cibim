// Cibim Liquid Glass tokens — Stitch v2 (approved by Emir 2026-12-27):
// deep navy base #081229 with subtle radial aurora pools (gold top, crimson
// upper-side, navy bottom) refracting through translucent navy glass panes
// with a specular rim. Values mirror the Stitch design system verbatim.
export const palette = { accent:'#E3B341', navy:'#102A5C', navyDeep:'#081229', crimson:'#B01E32', gold:'#D9A441', goldBright:'#E3B341', rim:'#C8502E', danger:'#FF8A80', income:'#71DBA6', white:'#FFFFFF', black:'#000000' } as const;
export const spacing = { xs:4, sm:8, md:12, lg:16, xl:24, xxl:32, page:20 } as const;
export const radius = { sm:12, md:18, lg:28, xl:34, pill:999 } as const;
export const fontFamily = { regular:'Vazirmatn_400Regular', medium:'Vazirmatn_500Medium', bold:'Vazirmatn_700Bold' } as const;
// Design-system scale: display 32/38, headline 24/32, title 17/15,
// body 15/13, label 14/12 (600 weights render with the loaded 500 face).
export const typography = {
  display:{fontFamily:fontFamily.bold,fontSize:32,lineHeight:38,letterSpacing:-0.4},
  headline:{fontFamily:fontFamily.bold,fontSize:24,lineHeight:32,letterSpacing:-0.2},
  title:{fontFamily:fontFamily.bold,fontSize:24,lineHeight:32,letterSpacing:-0.2},
  titleLg:{fontFamily:fontFamily.medium,fontSize:17,lineHeight:24},
  heading:{fontFamily:fontFamily.medium,fontSize:17,lineHeight:24},
  titleMd:{fontFamily:fontFamily.medium,fontSize:15,lineHeight:22},
  body:{fontFamily:fontFamily.regular,fontSize:15,lineHeight:24},
  bodyMedium:{fontFamily:fontFamily.medium,fontSize:15,lineHeight:24},
  bodyMd:{fontFamily:fontFamily.regular,fontSize:13,lineHeight:20},
  caption:{fontFamily:fontFamily.regular,fontSize:13,lineHeight:20},
  label:{fontFamily:fontFamily.medium,fontSize:14,lineHeight:20},
  labelSm:{fontFamily:fontFamily.medium,fontSize:12,lineHeight:16},
  amount:{fontFamily:fontFamily.bold,fontSize:36,lineHeight:44,letterSpacing:-0.4},
} as const;
export interface ThemeColors {
  background:string; surface:string; surfaceMuted:string; text:string; muted:string;
  border:string; accent:string; onAccent:string; danger:string; accentSoft:string;
  glass:string; glassStrong:string; glassBorder:string; specular:string; input:string;
  /** Glass pane linear gradient, top-start -> bottom-end (navy translucent). */
  glassFrom:string; glassTo:string; glassStrongFrom:string; glassStrongTo:string;
  /** Aurora pools as [r,g,b,peakAlpha]: gold top, crimson upper-side, navy bottom. */
  aurora:[readonly [number,number,number,number],readonly [number,number,number,number],readonly [number,number,number,number]];
  blurTint:'dark'|'light'; income:string;
}
export const lightColors: ThemeColors = {
  background:'#081229', surface:'rgba(16,42,92,0.52)', surfaceMuted:'rgba(255,255,255,0.10)',
  text:'#FFFFFF', muted:'rgba(208,216,238,0.82)', border:'rgba(255,255,255,0.22)',
  accent:palette.goldBright, onAccent:'#102A5C', danger:'#FFB4A8', accentSoft:'rgba(227,179,65,0.18)',
  glass:'rgba(16,42,92,0.52)', glassStrong:'rgba(16,42,92,0.62)', glassBorder:'rgba(255,255,255,0.24)',
  specular:'rgba(255,255,255,0.58)', input:'rgba(255,255,255,0.10)',
  glassFrom:'rgba(16,42,92,0.52)', glassTo:'rgba(8,18,41,0.68)',
  glassStrongFrom:'rgba(20,50,108,0.62)', glassStrongTo:'rgba(8,18,41,0.78)',
  aurora:[[217,164,65,0.44],[176,30,50,0.48],[16,42,92,0.90]], blurTint:'dark', income:palette.income,
};
export const darkColors: ThemeColors = {
  background:'#050812', surface:'rgba(11,16,34,0.60)', surfaceMuted:'rgba(255,255,255,0.08)',
  text:'#F2F4FA', muted:'rgba(199,208,230,0.78)', border:'rgba(255,255,255,0.18)',
  accent:'#F5BD58', onAccent:'#152E60', danger:'#FFB4AB', accentSoft:'rgba(245,189,88,0.16)',
  glass:'rgba(11,16,34,0.55)', glassStrong:'rgba(11,16,34,0.68)', glassBorder:'rgba(255,255,255,0.20)',
  specular:'rgba(255,255,255,0.48)', input:'rgba(255,255,255,0.08)',
  glassFrom:'rgba(16,42,92,0.42)', glassTo:'rgba(5,8,18,0.72)',
  glassStrongFrom:'rgba(16,42,92,0.52)', glassStrongTo:'rgba(5,8,18,0.82)',
  aurora:[[217,164,65,0.30],[176,30,50,0.34],[16,42,92,0.70]], blurTint:'dark', income:palette.income,
};
export type ThemePreference='light'|'dark'|'auto'; export type ResolvedTheme='light'|'dark';
