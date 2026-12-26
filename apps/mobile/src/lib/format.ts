import { isJalaliLocale, type Locale } from '../i18n';
import { currencyDef, type CurrencyCode } from './currency';
import { jalaliMonthNames, toJalaali } from './jalali';

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';
export const toFaDigits = (input: string | number): string => String(input).replace(/\d/g, (d) => FA[Number(d)]);
export const toEnDigits = (input: string): string =>
  input.replace(/[۰-۹]/g, (d) => String(FA.indexOf(d))).replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));

function localizeDigits(text: string, locale: Locale): string {
  if (locale === 'fa' || locale === 'az-Arab') return toFaDigits(text);
  if (locale === 'ar') return text.replace(/\d/g, (d) => AR[Number(d)]);
  return text;
}

/**
 * Locale-aware money formatting. `amountMinor` is the stored integer minor
 * unit (Rial for Iranian money — see currency.ts); the chosen currency only
 * changes display/entry unit, digits and grouping follow the UI locale.
 * E.g. stored 50000 with TOMAN -> "۵٬۰۰۰ تومان" (fa) / "5.000 tümen" (tr);
 * with IRR -> "۵۰٬۰۰۰ ریال"; stored 1250 with EUR -> "12,50 €" (de).
 */
export function formatMoney(amountMinor: number, locale: Locale, currency: CurrencyCode, currencyLabel: string, withUnit = true): string {
  const def = currencyDef(currency);
  const value = Math.abs(amountMinor) / def.minorPerUnit;
  let grouped: string;
  try {
    grouped = new Intl.NumberFormat(locale === 'az-Arab' ? 'fa' : locale, {
      minimumFractionDigits: def.decimals, maximumFractionDigits: def.decimals,
    }).format(value);
  } catch {
    const fixed = value.toFixed(def.decimals);
    const [int, frac] = fixed.split('.');
    const sep = locale === 'de' || locale === 'tr' || locale === 'az-Latn' ? '.' : locale === 'ru' ? ' ' : ',';
    grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (frac ? `${sep === ',' ? '.' : ','}${frac}` : '');
  }
  grouped = localizeDigits(toEnDigits(grouped), locale);
  const sign = amountMinor < 0 ? '−' : '';
  return `${sign}${grouped}${withUnit ? ` ${currencyLabel}` : ''}`;
}

/**
 * Parse a user-typed amount in the chosen display unit and return stored
 * integer minor units (Rial for TOMAN/IRR). Accepts Persian/Arabic/Latin
 * digits and , . ٫ as decimal separator for 2-decimal currencies.
 * Returns null if invalid or not positive.
 */
export function parseAmountToMinor(input: string, currency: CurrencyCode): number | null {
  const def = currencyDef(currency);
  let cleaned = toEnDigits(input).replace(/[٬\s']/g, '');
  if (def.decimals === 0) {
    cleaned = cleaned.replace(/[,.،]/g, '');
    if (!/^\d+$/.test(cleaned)) return null;
  } else {
    cleaned = cleaned.replace(/٫/g, '.');
    // Last separator followed by 1-2 digits is the decimal point; earlier ones group thousands.
    const m = /^(.*?)[.,](\d{1,2})$/.exec(cleaned);
    if (m) cleaned = `${m[1].replace(/[.,]/g, '')}.${m[2]}`;
    else cleaned = cleaned.replace(/[.,]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  }
  const minor = Math.round(Number(cleaned) * def.minorPerUnit);
  return Number.isFinite(minor) && minor > 0 ? minor : null;
}

const JALALI_MONTHS_AZ_ARAB = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

/** Jalali for fa/az-Arab, Gregorian (locale month names) for the rest. */
export function formatDate(iso: string, locale: Locale): string {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  if (isJalaliLocale(locale)) {
    const { jy, jm, jd } = toJalaali(d);
    const months = locale === 'az-Arab' ? JALALI_MONTHS_AZ_ARAB : jalaliMonthNames;
    return localizeDigits(`${jd} ${months[jm - 1]} ${jy}`, locale);
  }
  try {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** Current-month label: Jalali month for fa/az-Arab, Gregorian month otherwise. */
export function currentMonthLabel(locale: Locale, now = new Date()): string {
  if (isJalaliLocale(locale)) {
    const { jy, jm } = toJalaali(now);
    const months = locale === 'az-Arab' ? JALALI_MONTHS_AZ_ARAB : jalaliMonthNames;
    return localizeDigits(`${months[jm - 1]} ${jy}`, locale);
  }
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(now);
  } catch {
    return now.toISOString().slice(0, 7);
  }
}

export function isInCurrentMonth(iso: string, locale: Locale, now = new Date()): boolean {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return false;
  if (isJalaliLocale(locale)) {
    const a = toJalaali(d); const b = toJalaali(now); return a.jy === b.jy && a.jm === b.jm;
  }
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function uuid(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0; const v = c === 'x' ? r : (r & 0x3) | 0x8; return v.toString(16);
  });
}
