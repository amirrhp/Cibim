import type { MessageKey } from '../i18n/locales/fa';

/**
 * Currency model (independent of UI language):
 *
 * - Amounts are ALWAYS stored as integer minor units (`Transaction.amount`),
 *   locally in SQLite and on the server. No floats, ever.
 * - For Iranian money the stored minor unit is the **Rial**.
 *   "Toman" is only a display/entry unit: 1 toman = 10 rials, so
 *   display Toman = stored Rial / 10, and entering 5,000 toman stores 50,000.
 *   Switching between Rial and Toman is exact and lossless.
 * - For other currencies the stored minor unit is 1/100 of the unit
 *   (cents/kuruş/qəpik/kopecks/fils): entering 12.50 EUR stores 1250.
 * - There is NO exchange-rate conversion. The currency setting is the
 *   account's unit of account: pick it before entering data. Switching to a
 *   different currency family (e.g. Toman -> Euro) reinterprets existing
 *   stored amounts in the new unit; it does not convert their value.
 *   Language and currency are fully separate settings: Turkish UI with
 *   Rial, Toman or Euro amounts all work.
 */
export type CurrencyCode = 'TOMAN' | 'IRR' | 'EUR' | 'USD' | 'TRY' | 'AZN' | 'RUB' | 'AED';

export interface CurrencyDef {
  code: CurrencyCode;
  /** Stored minor units per 1 displayed unit. TOMAN: 10 rials. IRR: 1 rial. Others: 100. */
  minorPerUnit: number;
  /** Fraction digits shown/accepted for this unit. */
  decimals: number;
  symbol: string;
  nameKey: MessageKey;
}

export const CURRENCIES: CurrencyDef[] = [
  { code: 'TOMAN', minorPerUnit: 10, decimals: 0, symbol: 'تومان', nameKey: 'curToman' },
  { code: 'IRR', minorPerUnit: 1, decimals: 0, symbol: 'ریال', nameKey: 'curRial' },
  { code: 'EUR', minorPerUnit: 100, decimals: 2, symbol: '€', nameKey: 'curEuro' },
  { code: 'USD', minorPerUnit: 100, decimals: 2, symbol: '$', nameKey: 'curDollar' },
  { code: 'TRY', minorPerUnit: 100, decimals: 2, symbol: '₺', nameKey: 'curLira' },
  { code: 'AZN', minorPerUnit: 100, decimals: 2, symbol: '₼', nameKey: 'curManat' },
  { code: 'RUB', minorPerUnit: 100, decimals: 2, symbol: '₽', nameKey: 'curRuble' },
  { code: 'AED', minorPerUnit: 100, decimals: 2, symbol: 'د.إ', nameKey: 'curDirham' },
];

export const DEFAULT_CURRENCY: CurrencyCode = 'TOMAN';

export function currencyDef(code: CurrencyCode): CurrencyDef {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function isCurrencyCode(v: string | null): v is CurrencyCode {
  return !!v && CURRENCIES.some((c) => c.code === v);
}

/** TOMAN<->IRR is the only exact, rate-free conversion (1 toman = 10 rials). */
export function exactRate(primary: CurrencyCode, secondary: CurrencyCode): number | null {
  if (primary === 'TOMAN' && secondary === 'IRR') return 10;
  if (primary === 'IRR' && secondary === 'TOMAN') return 0.1;
  return null;
}

/**
 * Convert a stored amount (integer minor units of the primary currency) to
 * integer minor units of the secondary currency, using a user-entered rate
 * (secondary units per 1 primary unit). No external FX source is ever used.
 */
export function convertMinor(amountMinor: number, primary: CurrencyCode, secondary: CurrencyCode, rate: number): number {
  const primaryUnits = amountMinor / currencyDef(primary).minorPerUnit;
  return Math.round(primaryUnits * rate * currencyDef(secondary).minorPerUnit);
}
