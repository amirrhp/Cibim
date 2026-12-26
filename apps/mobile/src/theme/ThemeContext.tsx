import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ResolvedTheme, type ThemeColors, type ThemePreference } from './tokens';

const KEY = 'cibim.themePreference';
interface ThemeCtx { preference: ThemePreference; resolved: ResolvedTheme; colors: ThemeColors; setPreference: (p: ThemePreference) => void; }
const Ctx = createContext<ThemeCtx>({ preference: 'auto', resolved: 'light', colors: lightColors, setPreference: () => {} });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>('auto');
  useEffect(() => { AsyncStorage.getItem(KEY).then((v) => { if (v === 'light' || v === 'dark' || v === 'auto') setPref(v); }).catch(() => {}); }, []);
  const setPreference = (p: ThemePreference) => { setPref(p); AsyncStorage.setItem(KEY, p).catch(() => {}); };
  const resolved: ResolvedTheme = preference === 'auto' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const value = useMemo(() => ({ preference, resolved, colors: resolved === 'dark' ? darkColors : lightColors, setPreference }), [preference, resolved]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
