import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { LOCALES, useI18n } from '../i18n';
import { convertMinor, CURRENCIES, currencyDef, exactRate } from '../lib/currency';
import { formatMoney, toEnDigits } from '../lib/format';
import { useCurrency } from '../lib/CurrencyContext';
import { useTheme } from '../theme/ThemeContext';
import { palette, radius, spacing, typography } from '../theme/tokens';
import { PressableScale } from './Animated';
import { LOGO_DATA_URI } from './logoData';
export function useDir() {
  const { isRTL } = useI18n();
  return { isRTL, direction: (isRTL ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    text: { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' } as const,
    row: { flexDirection: 'row', direction: isRTL ? 'rtl' : 'ltr' } as const };
}
function useDirStyle() { return useDir().text; }
const BlurTargetCtx = createContext<any>(null);

/**
 * One aurora light pool: concentric translucent rings whose alpha accumulates
 * toward the centre, approximating the Stitch radial-gradient falloff
 * (no SVG dependency). Physical placement matches the Stitch screenshot in
 * both directions: gold top, crimson upper-side, navy bottom.
 */
function AuroraPool({ rgb, peak, size, style }: { rgb: readonly [number, number, number, number]; peak: number; size: number; style: ViewStyle }) {
  const rings = 56;
  const step = 1 - Math.pow(1 - peak, 1 / rings); // per-ring alpha so centre ~= peak
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      {Array.from({ length: rings }, (_, i) => {
        const d = size * (1 - i / rings);
        const inset = (size - d) / 2;
        return <View key={i} style={{ position: 'absolute', top: inset, left: inset, width: d, height: d, borderRadius: d / 2, backgroundColor: `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${step.toFixed(3)})` }} />;
      })}
    </View>
  );
}
export function AmbientBackground({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme(); const targetRef = useRef<any>(null);
  const [gold, crimson, navy] = colors.aurora;
  return (
    <BlurTargetCtx.Provider value={targetRef}>
      <View style={{ flex: 1, backgroundColor: colors.background, overflow: 'hidden' }}>
        <BlurTargetView ref={targetRef} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: colors.background }]}>
          <AuroraPool rgb={navy} peak={navy[3]} size={680} style={{ bottom: -300, left: -160 }} />
          <AuroraPool rgb={crimson} peak={crimson[3]} size={600} style={{ top: '6%', right: -300 }} />
          <AuroraPool rgb={gold} peak={gold[3]} size={560} style={{ top: -260, left: -170 }} />
        </BlurTargetView>
        {children}
      </View>
    </BlurTargetCtx.Provider>
  );
}
/**
 * Liquid Glass pane: backdrop blur + navy translucent linear gradient
 * rgba(16,42,92,.52) -> rgba(8,18,41,.68), specular top rim, radius 34.
 */
export function Glass({ children, style, strong }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const { colors } = useTheme(); const target = useContext(BlurTargetCtx);
  return (
    <BlurView blurTarget={target ?? undefined} blurMethod="dimezisBlurView" intensity={strong ? 60 : 45} tint={colors.blurTint}
      style={[styles.glass, { borderColor: colors.glassBorder, borderTopColor: colors.specular }, style]}>
      <LinearGradient pointerEvents="none"
        colors={[strong ? colors.glassStrongFrom : colors.glassFrom, strong ? colors.glassStrongTo : colors.glassTo]}
        start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', colors.specular, 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: 28, right: 28, height: 1.5, opacity: 0.8 }} />
      {children}
    </BlurView>
  );
}
export function Screen({ title, subtitle, header, children }: { title?: string; subtitle?: string; header?: React.ReactNode; children: React.ReactNode }) {
  const { colors } = useTheme(); const { direction, text } = useDir();
  return (
    <View style={[styles.screen, { direction }]}>
      {!!header && <View>{header}</View>}
      {!!title && <View style={{ gap: 2 }}>
        <Text style={[typography.title, text, { color: colors.text }]}>{title}</Text>
        {!!subtitle && <Text style={[typography.body, text, { color: colors.muted }]}>{subtitle}</Text>}
      </View>}
      {children}
    </View>
  );
}
export function SectionTitle({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme(); const dir = useDirStyle();
  return <Text style={[typography.heading, dir, { color: colors.text, marginTop: spacing.sm }]}>{children}</Text>;
}
/** Emir's real logo artwork (embedded base64, transparent background). */
export function LogoMark({ size = 56 }: { size?: number }) {
  return <Image source={{ uri: LOGO_DATA_URI }} resizeMode="contain" style={{ width: size, height: size }} accessibilityLabel="Cibim" />;
}
/** Centered logo in a navy squircle tile with a crimson/orange rim (Stitch hero). */
export function LogoTile({ size = 128 }: { size?: number }) {
  const rim = Math.max(4, size * 0.04);
  return (
    <LinearGradient colors={['#E07A45', palette.rim, palette.crimson]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.3, padding: rim, alignSelf: 'center',
        shadowColor: '#040A1C', shadowOpacity: 0.55, shadowRadius: 28, shadowOffset: { width: 0, height: 16 }, elevation: 12 }}>
      <LinearGradient colors={['#1B3A75', '#0D2350', '#081229']} start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }}
        style={{ flex: 1, borderRadius: size * 0.3 - rim, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'rgba(255,255,255,0.55)' }}>
        <LogoMark size={size * 0.78} />
      </LinearGradient>
    </LinearGradient>
  );
}
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Glass style={[styles.card, style]}>{children}</Glass>;
}
export function Label({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme(); const dir = useDirStyle();
  return <Text style={[typography.label, dir, { color: colors.muted }]}>{children}</Text>;
}
export function BodyText({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  const { colors } = useTheme(); const dir = useDirStyle();
  return <Text style={[typography.body, dir, { color: muted ? colors.muted : colors.text }]}>{children}</Text>;
}
/**
 * Droplet pill button (~52 high). Primary is the Stitch droplet gradient
 * gold -> navy -> crimson (translucent glass, never solid crimson);
 * ghost is a pale glass droplet. Optional gold icon sits beside the label.
 */
export function Button({ title, onPress, loading, ghost, icon }: { title: string; onPress: () => void; loading?: boolean; ghost?: boolean; icon?: React.ReactNode }) {
  const { colors } = useTheme();
  const content = loading
    ? <ActivityIndicator color="#fff" />
    : (<View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        {!!icon && icon}
        <Text style={[typography.titleMd, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      </View>);
  if (ghost) return (
    <PressableScale onPress={onPress} disabled={loading}>
      <LinearGradient colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.07)', 'rgba(217,164,65,0.12)']} locations={[0, 0.58, 1]}
        start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }} style={[styles.button, styles.buttonGhost]}>
        {content}
      </LinearGradient>
    </PressableScale>
  );
  return (
    <PressableScale onPress={onPress} disabled={loading}>
      <LinearGradient colors={['rgba(217,164,65,0.42)', 'rgba(16,42,92,0.78)', 'rgba(176,30,50,0.46)']} locations={[0, 0.54, 1]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.button, styles.buttonPrimary]}>
        {content}
      </LinearGradient>
    </PressableScale>
  );
}
export function Field(props: TextInputProps) {
  const { colors } = useTheme(); const dir = useDirStyle(); const { style, ...rest } = props;
  return <TextInput placeholderTextColor={colors.muted} {...rest} style={[styles.field, typography.body, dir, { color: colors.text, backgroundColor: colors.input, borderColor: colors.glassBorder, borderTopColor: colors.specular }, style]} />;
}
export function Chip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} style={[styles.chip, selected ? { backgroundColor: palette.goldBright, borderColor: palette.goldBright } : { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
      <Text style={[typography.caption, { color: selected ? palette.navy : colors.text }]}>{title}</Text>
    </PressableScale>
  );
}
export function ErrorText({ message }: { message: string | null }) {
  const { colors } = useTheme(); const dir = useDirStyle();
  if (!message) return null;
  return <Text style={[typography.caption, dir, { color: colors.danger }]}>{message}</Text>;
}
export function ChipRow({ children }: { children: React.ReactNode }) {
  const { direction } = useDir();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, direction }}>{children}</View>;
}
export function LanguagePicker() {
  const { locale, setLocale, t, directionMismatch } = useI18n();
  return (<View style={{ gap: spacing.sm }}><Label>{t('language')}</Label>
    <ChipRow>{LOCALES.map((l) => <Chip key={l.code} title={l.label} selected={locale === l.code} onPress={() => setLocale(l.code)} />)}</ChipRow>
    {directionMismatch && <Label>{t('rtlRestartHint')}</Label>}</View>);
}
export function CurrencyPicker() {
  const { currency, setCurrency, secondary, setSecondary, rate, setRate } = useCurrency();
  const { t } = useI18n(); const [rateText, setRateText] = useState('');
  useEffect(() => { setRateText(rate ? String(rate) : ''); }, [rate, secondary, currency]);
  const exact = secondary ? exactRate(currency, secondary) : null;
  const chip = (c: (typeof CURRENCIES)[number]) => `${t(c.nameKey)} (${c.code})`;
  return (<View style={{ gap: spacing.sm }}>
    <Label>{t('primaryCurrency')}</Label>
    <ChipRow>{CURRENCIES.map((c) => <Chip key={c.code} title={chip(c)} selected={currency === c.code} onPress={() => setCurrency(c.code)} />)}</ChipRow>
    <Label>{t('secondaryCurrency')}</Label>
    <ChipRow><Chip title={t('secondaryNone')} selected={secondary === null} onPress={() => setSecondary(null)} />
      {CURRENCIES.filter((c) => c.code !== currency).map((c) => <Chip key={c.code} title={chip(c)} selected={secondary === c.code} onPress={() => setSecondary(c.code)} />)}</ChipRow>
    {secondary && (exact !== null ? <Label>{t('rateExactHint')}</Label> : (<>
      <Label>{t('exchangeRate')}</Label>
      <Field placeholder={t('exchangeRateHint', { primary: t(currencyDef(currency).nameKey), secondary: t(currencyDef(secondary).nameKey) })} value={rateText} keyboardType="decimal-pad"
        onChangeText={(v) => { setRateText(v); const n = Number(toEnDigits(v).replace(/,/g, '.')); setRate(Number.isFinite(n) && n > 0 ? n : null); }} />
      <Label>{t('exchangeRateHint', { primary: t(currencyDef(currency).nameKey), secondary: t(currencyDef(secondary).nameKey) })}</Label></>))}
    <Label>{t('currencyHint')}</Label></View>);
}
export function Money({ amountMinor, sign, prominent, color }: { amountMinor: number; sign?: string; prominent?: boolean; color?: string }) {
  const { colors } = useTheme(); const { t, locale, isRTL } = useI18n();
  const { currency, def, secondary, secondaryDef, effectiveRate } = useCurrency();
  const align = { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' } as const;
  const primary = `${sign ?? ''}${formatMoney(amountMinor, locale, currency, t(def.nameKey), true)}`;
  const secondaryText = secondary && secondaryDef && effectiveRate ? `≈ ${sign ?? ''}${formatMoney(convertMinor(Math.abs(amountMinor), currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}` : null;
  return (<View>
    <Text style={[prominent ? typography.amount : typography.bodyMedium, align, { color: color ?? colors.text }]}>{primary}</Text>
    {!!secondaryText && <Text style={[typography.caption, align, { color: colors.muted }]}>{secondaryText}</Text>}
  </View>);
}
const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.page, paddingTop: 56, gap: spacing.xl },
  glass: { borderWidth: 1, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: 'rgba(8,18,41,0.35)' },
  card: { padding: spacing.xl, gap: spacing.lg },
  button: { borderRadius: radius.pill, minHeight: 52, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center' },
  buttonPrimary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.30)', borderTopColor: 'rgba(255,255,255,0.68)', shadowColor: '#040A1C', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  buttonGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', borderTopColor: 'rgba(255,255,255,0.58)', backgroundColor: 'rgba(16,42,92,0.35)', shadowColor: '#040A1C', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
  field: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, minHeight: 52, paddingVertical: spacing.md },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: 9 },
});
