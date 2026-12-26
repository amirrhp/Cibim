import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { currencyDef, DEFAULT_CURRENCY, exactRate, isCurrencyCode, type CurrencyCode, type CurrencyDef } from './currency';

const KEY = 'cibim.currency';
const KEY_SECONDARY = 'cibim.currency.secondary';
const KEY_RATE = 'cibim.currency.rate'; // JSON {primary, secondary, rate} — rate is pair-specific

interface CurrencyCtx {
  currency: CurrencyCode;
  def: CurrencyDef;
  setCurrency: (c: CurrencyCode) => void;
  /** Optional second display currency; null = single-currency mode. */
  secondary: CurrencyCode | null;
  secondaryDef: CurrencyDef | null;
  setSecondary: (c: CurrencyCode | null) => void;
  /** Secondary units per 1 primary unit, entered manually by the user (never fetched). */
  rate: number | null;
  setRate: (r: number | null) => void;
  /** Effective rate: exact for TOMAN<->IRR, else the manual rate. */
  effectiveRate: number | null;
}

const Ctx = createContext<CurrencyCtx>({
  currency: DEFAULT_CURRENCY, def: currencyDef(DEFAULT_CURRENCY), setCurrency: () => {},
  secondary: null, secondaryDef: null, setSecondary: () => {}, rate: null, setRate: () => {},
  effectiveRate: null,
});
export const useCurrency = () => useContext(Ctx);

/** Currency settings, persisted separately from the UI language (cibim.locale). */
export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [secondary, setSecondaryState] = useState<CurrencyCode | null>(null);
  const [rate, setRateState] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const [primary, sec, rateJson] = await Promise.all([
        AsyncStorage.getItem(KEY), AsyncStorage.getItem(KEY_SECONDARY), AsyncStorage.getItem(KEY_RATE),
      ]).catch(() => [null, null, null] as const);
      const p = isCurrencyCode(primary) ? primary : DEFAULT_CURRENCY;
      const s = isCurrencyCode(sec) && sec !== p ? sec : null;
      setCurrencyState(p); setSecondaryState(s);
      if (rateJson && s) {
        try {
          const parsed = JSON.parse(rateJson) as { primary?: string; secondary?: string; rate?: number };
          // A manual rate only applies to the pair it was entered for.
          if (parsed.primary === p && parsed.secondary === s && typeof parsed.rate === 'number' && parsed.rate > 0) {
            setRateState(parsed.rate);
          }
        } catch { /* ignore corrupt rate */ }
      }
    })();
  }, []);

  const persistRate = useCallback((p: CurrencyCode, s: CurrencyCode | null, r: number | null) => {
    if (s && r && r > 0) AsyncStorage.setItem(KEY_RATE, JSON.stringify({ primary: p, secondary: s, rate: r })).catch(() => {});
    else AsyncStorage.removeItem(KEY_RATE).catch(() => {});
  }, []);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    AsyncStorage.setItem(KEY, c).catch(() => {});
    setSecondaryState((s) => {
      const next = s === c ? null : s;
      if (next !== s) AsyncStorage.removeItem(KEY_SECONDARY).catch(() => {});
      return next;
    });
    setRateState(null); persistRate(c, null, null); // pair changed: old manual rate no longer applies
  }, [persistRate]);

  const setSecondary = useCallback((c: CurrencyCode | null) => {
    setSecondaryState(c);
    if (c) AsyncStorage.setItem(KEY_SECONDARY, c).catch(() => {});
    else AsyncStorage.removeItem(KEY_SECONDARY).catch(() => {});
    setRateState(null); persistRate(currency, null, null);
  }, [currency, persistRate]);

  const setRate = useCallback((r: number | null) => {
    const valid = r && Number.isFinite(r) && r > 0 ? r : null;
    setRateState(valid);
    persistRate(currency, secondary, valid);
  }, [currency, secondary, persistRate]);

  const value = useMemo<CurrencyCtx>(() => ({
    currency, def: currencyDef(currency), setCurrency,
    secondary, secondaryDef: secondary ? currencyDef(secondary) : null, setSecondary,
    rate, setRate,
    effectiveRate: secondary ? (exactRate(currency, secondary) ?? rate) : null,
  }), [currency, setCurrency, secondary, setSecondary, rate, setRate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
