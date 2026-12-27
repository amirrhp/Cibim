import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { LOCALES, useI18n } from '../i18n';
import { convertMinor, CURRENCIES, currencyDef, exactRate } from '../lib/currency';
import { formatMoney, toEnDigits } from '../lib/format';
import { useCurrency } from '../lib/CurrencyContext';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography } from '../theme/tokens';
import { PressableScale } from './Animated';

export function useDir() {
  const { isRTL } = useI18n();
  return {
    isRTL,
    direction: (isRTL ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    text: { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' } as const,
    row: { flexDirection: 'row', direction: isRTL ? 'rtl' : 'ltr' } as const,
  };
}
function useDirStyle() { return useDir().text; }

export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  const { colors } = useTheme(); const { direction, text } = useDir();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, direction }]}>
      <View style={{ gap: 2 }}>
        <Text style={[typography.title, text, { color: colors.text }]}>{title}</Text>
        {!!subtitle && <Text style={[typography.body, text, { color: colors.muted }]}>{subtitle}</Text>}
      </View>
      {children}
    </View>
  );
}
export function SectionTitle({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme(); const dir = useDirStyle();
  return <Text style={[typography.heading, dir, { color: colors.text, marginTop: spacing.sm }]}>{children}</Text>;
}
export function LogoMark({ size = 56 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size*0.42, height: size*0.42, borderWidth: Math.max(3, size*0.07), borderColor: colors.onAccent, borderTopWidth: Math.max(3, size*0.07), borderBottomLeftRadius: size*0.22, borderBottomRightRadius: size*0.22, borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
      <View style={{ position:'absolute', top: size*0.16, width: size*0.16, height: size*0.16, borderRadius: size*0.08, backgroundColor: colors.onAccent }} />
    </View>
  );
}
export function Card({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>;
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
  return (
    <PressableScale onPress={onPress} disabled={loading}
      style={[styles.button, ghost ? { backgroundColor: colors.surfaceMuted } : { backgroundColor: colors.accent }]}>
      {loading ? <ActivityIndicator color={ghost ? colors.text : colors.onAccent} />
        : <Text style={[typography.bodyMedium, { color: ghost ? colors.text : colors.onAccent }]}>{title}</Text>}
    </PressableScale>
  );
}
export function Field(props: TextInputProps) {
  const { colors } = useTheme(); const dir = useDirStyle();
  const { style, ...rest } = props;
  return <TextInput placeholderTextColor={colors.muted} {...rest}
    style={[styles.field, typography.body, dir, { color: colors.text, backgroundColor: colors.surfaceMuted }, style]} />;
}
export function Chip({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} style={[styles.chip, { borderColor: selected ? colors.text : colors.border, backgroundColor: selected ? colors.text : colors.surface }]}>
      <Text style={[typography.caption, { color: selected ? colors.background : colors.text }]}>{title}</Text>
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
/** Language picker: all locales, persisted via I18nProvider. */
export function LanguagePicker() {
  const { locale, setLocale, t, directionMismatch } = useI18n();
  return (
    <View style={{ gap: spacing.sm }}>
      <Label>{t('language')}</Label>
      <ChipRow>{LOCALES.map((l) => (
          <Chip key={l.code} title={l.label} selected={locale === l.code} onPress={() => setLocale(l.code)} />
        ))}</ChipRow>
      {directionMismatch && <Label>{t('rtlRestartHint')}</Label>}
    </View>
  );
}

/** Currency picker: primary + optional secondary with manual rate. Independent of language. */
export function CurrencyPicker() {
  const { currency, setCurrency, secondary, setSecondary, rate, setRate } = useCurrency();
  const { t } = useI18n();
  const [rateText, setRateText] = useState('');
  useEffect(() => { setRateText(rate ? String(rate) : ''); }, [rate, secondary, currency]);
  const exact = secondary ? exactRate(currency, secondary) : null;
  const chip = (c: (typeof CURRENCIES)[number]) => `${t(c.nameKey)} (${c.code})`;
  return (
    <View style={{ gap: spacing.sm }}>
      <Label>{t('primaryCurrency')}</Label>
      <ChipRow>{CURRENCIES.map((c) => (
          <Chip key={c.code} title={chip(c)} selected={currency === c.code} onPress={() => setCurrency(c.code)} />
        ))}</ChipRow>
      <Label>{t('secondaryCurrency')}</Label>
      <ChipRow>
        <Chip title={t('secondaryNone')} selected={secondary === null} onPress={() => setSecondary(null)} />
        {CURRENCIES.filter((c) => c.code !== currency).map((c) => (
          <Chip key={c.code} title={chip(c)} selected={secondary === c.code} onPress={() => setSecondary(c.code)} />
        ))}
      </ChipRow>
      {secondary && (exact !== null ? <Label>{t('rateExactHint')}</Label> : (
        <>
          <Label>{t('exchangeRate')}</Label>
          <Field placeholder={t('exchangeRateHint', { primary: t(currencyDef(currency).nameKey), secondary: t(currencyDef(secondary).nameKey) })}
            value={rateText} keyboardType="decimal-pad"
            onChangeText={(v) => {
              setRateText(v);
              const n = Number(toEnDigits(v).replace(/,/g, '.'));
              setRate(Number.isFinite(n) && n > 0 ? n : null);
            }} />
          <Label>{t('exchangeRateHint', { primary: t(currencyDef(currency).nameKey), secondary: t(currencyDef(secondary).nameKey) })}</Label>
        </>
      ))}
      <Label>{t('currencyHint')}</Label>
    </View>
  );
}


/**
 * Money display: primary currency prominent; when a secondary currency and a
 * (manual or exact) rate are set, the converted value shows smaller below.
 */
export function Money({ amountMinor, sign, prominent }: { amountMinor: number; sign?: string; prominent?: boolean }) {
  const { colors } = useTheme();
  const { t, locale, isRTL } = useI18n();
  const { currency, def, secondary, secondaryDef, effectiveRate } = useCurrency();
  const align = { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr' } as const;
  const primary = `${sign ?? ''}${formatMoney(amountMinor, locale, currency, t(def.nameKey), !prominent ? false : true)}`;
  const secondaryText = secondary && secondaryDef && effectiveRate
    ? `≈ ${sign ?? ''}${formatMoney(convertMinor(Math.abs(amountMinor), currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}`
    : null;
  return (
    <View>
      <Text style={[prominent ? typography.amount : typography.bodyMedium, align, { color: colors.text }]}>{primary}</Text>
      {!!secondaryText && <Text style={[typography.caption, align, { color: colors.muted }]}>{secondaryText}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: spacing.xxl, gap: spacing.lg },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: 20, gap: spacing.md },
  button: { borderRadius: radius.pill, minHeight: 54, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  field: { borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 54, paddingVertical: 12 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9 },
});
