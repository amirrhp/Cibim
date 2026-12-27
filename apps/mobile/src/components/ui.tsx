import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { LOCALES, useI18n } from '../i18n';
import { convertMinor, CURRENCIES, currencyDef, exactRate } from '../lib/currency';
import { formatMoney, toEnDigits } from '../lib/format';
import { useCurrency } from '../lib/CurrencyContext';
import { useTheme } from '../theme/ThemeContext';
import { palette, radius, spacing, typography } from '../theme/tokens';
import { PressableScale } from './Animated';
export function useDir() {
  const { isRTL } = useI18n();
  return { isRTL, direction: (isRTL ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    text: { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' } as const,
    row: { flexDirection: 'row', direction: isRTL ? 'rtl' : 'ltr' } as const };
}
function useDirStyle() { return useDir().text; }
const BlurTargetCtx = createContext<any>(null);
export function AmbientBackground({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme(); const targetRef = useRef<any>(null);
  return (
    <BlurTargetCtx.Provider value={targetRef}>
      <View style={{ flex: 1, backgroundColor: colors.background, overflow: 'hidden' }}>
        <BlurTargetView ref={targetRef} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
          <LinearGradient colors={colors.aurora} locations={[0, 0.38, 0.72, 1]} start={{ x: 0.85, y: 0 }} end={{ x: 0.1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={[styles.glow, { top: -120, insetInlineEnd: -80, backgroundColor: 'rgba(217,164,65,0.50)' }]} />
          <View style={[styles.glow, { top: '32%', insetInlineStart: -160, backgroundColor: 'rgba(176,30,50,0.55)' }]} />
          <View style={[styles.glow, { bottom: -140, insetInlineEnd: -60, backgroundColor: 'rgba(27,58,117,0.80)' }]} />
        </BlurTargetView>
        {children}
      </View>
    </BlurTargetCtx.Provider>
  );
}
export function Glass({ children, style, strong }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean }) {
  const { colors } = useTheme(); const target = useContext(BlurTargetCtx);
  return (
    <BlurView blurTarget={target ?? undefined} blurMethod="dimezisBlurView" intensity={strong ? 55 : 38} tint={colors.blurTint}
      style={[styles.glass, { backgroundColor: strong ? colors.glassStrong : colors.glass, borderColor: colors.glassBorder, borderTopColor: colors.specular }, style]}>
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
export function LogoMark({ size = 56 }: { size?: number }) {
  const navy = '#12275A', crimson = '#A6192E', gold = '#E3B341';
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', top: size * 0.08, width: size * 0.44, height: size * 0.44, borderRadius: size * 0.22, backgroundColor: gold, borderWidth: Math.max(2, size * 0.035), borderColor: '#B8860B', zIndex: 1 }} />
      <View style={{ position: 'absolute', bottom: size * 0.06, width: size * 0.92, height: size * 0.62, backgroundColor: navy, borderTopLeftRadius: size * 0.1, borderTopRightRadius: size * 0.1, borderBottomLeftRadius: size * 0.34, borderBottomRightRadius: size * 0.34, overflow: 'hidden' }}>
        <View style={{ height: size * 0.2, backgroundColor: crimson, borderBottomWidth: Math.max(2, size * 0.03), borderBottomColor: gold }} />
      </View>
    </View>
  );
}
export function LogoTile({ size = 132 }: { size?: number }) {
  return (
    <Glass strong style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(200,70,50,0.85)', alignSelf: 'center', padding: 0 }}>
      <LogoMark size={size * 0.72} />
    </Glass>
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
export function Button({ title, onPress, loading, ghost }: { title: string; onPress: () => void; loading?: boolean; ghost?: boolean }) {
  const { colors } = useTheme();
  if (ghost) return (
    <PressableScale onPress={onPress} disabled={loading}>
      <Glass style={styles.button}>{loading ? <ActivityIndicator color={colors.text} /> : <Text style={[typography.bodyMedium, { color: colors.text }]}>{title}</Text>}</Glass>
    </PressableScale>
  );
  return (
    <PressableScale onPress={onPress} disabled={loading}>
      <LinearGradient colors={[palette.crimson, palette.navy]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.button, styles.buttonPrimary]}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={[typography.bodyMedium, { color: '#fff' }]}>{title}</Text>}
      </LinearGradient>
    </PressableScale>
  );
}
export function Field(props: TextInputProps) {
  const { colors } = useTheme(); const dir = useDirStyle(); const { style, ...rest } = props;
  return <TextInput placeholderTextColor={colors.muted} {...rest} style={[styles.field, typography.body, dir, { color: colors.text, backgroundColor: colors.input, borderColor: colors.glassBorder }, style]} />;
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
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: spacing.xxl, gap: spacing.lg },
  glow: { position: 'absolute', width: 420, height: 420, borderRadius: 210, opacity: 0.32 },
  glass: { borderWidth: 1, borderRadius: radius.lg, overflow: 'hidden' },
  card: { padding: 20, gap: spacing.md },
  button: { borderRadius: radius.pill, minHeight: 56, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  buttonPrimary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', shadowColor: palette.crimson, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  field: { borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.md, minHeight: 56, paddingVertical: 12 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9 },
});
