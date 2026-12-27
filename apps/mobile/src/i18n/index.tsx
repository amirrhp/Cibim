import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager, Platform } from 'react-native';
import { ar } from './locales/ar';
import { azArab } from './locales/azArab';
import { azLatn } from './locales/azLatn';
import { de } from './locales/de';
import { en } from './locales/en';
import { fa, type MessageKey, type Messages } from './locales/fa';
import { ru } from './locales/ru';
import { tr } from './locales/tr';

export type Locale = 'fa' | 'en' | 'az-Latn' | 'az-Arab' | 'tr' | 'de' | 'ru' | 'ar';

export const LOCALES: { code: Locale; label: string; rtl: boolean; jalali: boolean }[] = [
  { code: 'fa', label: 'فارسی', rtl: true, jalali: true },
  { code: 'az-Arab', label: 'آذربایجانی (عربی)', rtl: true, jalali: true },
  { code: 'az-Latn', label: 'Azərbaycanca (latın)', rtl: false, jalali: false },
  { code: 'en', label: 'English', rtl: false, jalali: false },
  { code: 'tr', label: 'Türkçe', rtl: false, jalali: false },
  { code: 'de', label: 'Deutsch', rtl: false, jalali: false },
  { code: 'ru', label: 'Русский', rtl: false, jalali: false },
  { code: 'ar', label: 'العربية', rtl: true, jalali: false },
];

const MESSAGES: Record<Locale, Messages> = {
  fa, en, 'az-Latn': azLatn, 'az-Arab': azArab, tr, de, ru, ar,
};

export const isRtlLocale = (l: Locale) => LOCALES.find((x) => x.code === l)?.rtl ?? false;
export const isJalaliLocale = (l: Locale) => LOCALES.find((x) => x.code === l)?.jalali ?? false;

const KEY = 'cibim.locale';

export type TFunction = (key: MessageKey, params?: Record<string, string | number>) => string;

interface I18nCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: TFunction;
  isRTL: boolean;
  /** True when native layout direction differs from the locale (needs app restart). */
  directionMismatch: boolean;
}

const Ctx = createContext<I18nCtx>({
  locale: 'fa', setLocale: () => {}, t: (k) => fa[k], isRTL: true, directionMismatch: false,
});
export const useI18n = () => useContext(Ctx);

/** Map known backend error detail strings to localized messages. */
const ERROR_KEYS: Record<string, MessageKey> = {
  'invalid email or password': 'errInvalidCredentials',
  'email already registered': 'errEmailTaken',
  'invalid invite code': 'errInvalidInvite',
  'user already belongs to a family': 'errAlreadyFamily',
  'invalid or expired token': 'errSessionExpired',
  'invalid or expired refresh token': 'errSessionExpired',
  'missing bearer token': 'errSessionExpired',
  'category not found': 'errNotFound',
  'transaction not found': 'errNotFound',
  'user does not belong to a family': 'errNotFound',
};

export function localizeError(t: TFunction, e: unknown): string {
  const message = e instanceof Error ? e.message : '';
  const key = ERROR_KEYS[message];
  if (key) return t(key);
  const server = /^خطای سرور \((\d+)\)$/.exec(message) ?? /^Server error \((\d+)\)$/.exec(message);
  if (server) return t('serverError', { status: server[1] });
  return message && !/[؀-ۿ]/.test(message) ? t('genericError') : message || t('genericError');
}

/** Local starter / server-seeded default category ids and Persian names -> message key. */
const CATEGORY_KEYS: Record<string, MessageKey> = {
  'local-food': 'catFood', 'local-transport': 'catTransport', 'local-home': 'catHome',
  'local-health': 'catHealth', 'local-other-expense': 'catOtherExpense',
  'local-salary': 'catSalary', 'local-other-income': 'catOtherIncome',
  'خوراک': 'catFood', 'حمل‌ونقل': 'catTransport', 'خانه': 'catHome', 'درمان': 'catHealth',
  'سایر هزینه‌ها': 'catOtherExpense', 'حقوق': 'catSalary', 'سایر درآمدها': 'catOtherIncome',
  'خوراک و رستوران': 'catFood', 'سوپرمارکت': 'catSupermarket', 'خانه و اجاره': 'catHome',
  'قبض و اشتراک': 'catBills', 'درمان و سلامت': 'catHealth', 'پوشاک': 'catClothing',
  'تفریح': 'catEntertainment', 'آموزش': 'catEducation',
};

export function categoryLabel(t: TFunction, cat: { id: string; name: string }): string {
  const key = CATEGORY_KEYS[cat.id] ?? CATEGORY_KEYS[cat.name];
  return key ? t(key) : cat.name;
}

function applyDirection(locale: Locale) {
  const rtl = isRtlLocale(locale);
  I18nManager.allowRTL(true);
  // On native, forceRTL only takes full effect after an app reload; text styles
  // also follow the locale immediately via useI18n().isRTL.
  if (I18nManager.isRTL !== rtl) I18nManager.forceRTL(rtl);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('fa');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v && LOCALES.some((l) => l.code === v)) {
        setLocaleState(v as Locale);
        applyDirection(v as Locale);
      } else {
        applyDirection('fa');
      }
    }).catch(() => applyDirection('fa'));
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    applyDirection(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);

  const t = useCallback<TFunction>((key, params) => {
    let text: string = MESSAGES[locale][key] ?? fa[key];
    // split/join replaces every occurrence (budgetRemaining repeats {currency}).
    if (params) for (const [k, v] of Object.entries(params)) text = text.split(`{${k}}`).join(String(v));
    return text;
  }, [locale]);

  const value = useMemo<I18nCtx>(() => ({
    locale,
    setLocale,
    t,
    isRTL: isRtlLocale(locale),
    directionMismatch: false, // layout direction applied via style per-locale, no restart needed
  }), [locale, setLocale, t]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
