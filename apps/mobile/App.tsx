// Direct subpath imports: bundled TTFs only. The package root also exports
// metadata with fonts.gstatic.com URLs — deliberately not imported (no CDN).
import { useFonts } from '@expo-google-fonts/vazirmatn/useFonts';
// @ts-expect-error direct TTF asset imports from the font package
import Vazirmatn_400Regular from '@expo-google-fonts/vazirmatn/400Regular/Vazirmatn_400Regular.ttf';
// @ts-expect-error direct TTF asset imports from the font package
import Vazirmatn_500Medium from '@expo-google-fonts/vazirmatn/500Medium/Vazirmatn_500Medium.ttf';
// @ts-expect-error direct TTF asset imports from the font package
import Vazirmatn_700Bold from '@expo-google-fonts/vazirmatn/700Bold/Vazirmatn_700Bold.ttf';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { api, clearTokens, loadTokens } from './src/api/client';
import type { Category, Family, FamilyMember, Transaction, User } from './src/api/types';
import { uuid } from './src/lib/format';
import AuthScreen from './src/screens/AuthScreen';
import LockScreen from './src/screens/LockScreen';
import { hasPin, LOCK_TIMEOUT_MS } from './src/lib/appLock';
import { FamilyScreen, HomeScreen, QuickAddModal, SettingsScreen, TransactionsScreen, type QuickAddInput } from './src/screens/MainScreens';
import type { Repository } from './src/store/repository';
import { createRepository } from './src/store/sqliteRepository';
import { normalizeTransaction, syncNow } from './src/store/sync';
import { clearLocalProfile, ensureLocalProfile, loadLocalProfile, localProfileToUser, saveLocalProfile } from './src/lib/localProfile';
import { I18nProvider, useI18n } from './src/i18n';
import { CurrencyProvider } from './src/lib/CurrencyContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { typography } from './src/theme/tokens';
import { FadeSlideIn, PressableScale } from './src/components/Animated';
import { AmbientBackground, Glass } from './src/components/ui';
import { LinearGradient } from 'expo-linear-gradient';
import { palette } from './src/theme/tokens';

// Direction (RTL/LTR) is driven by the selected locale in I18nProvider.

// Local starter categories, used until/unless the server provides its own.
const DEFAULT_CATEGORIES: Category[] = [
  { id: 'local-food', name: 'خوراک', kind: 'expense' }, { id: 'local-transport', name: 'حمل‌ونقل', kind: 'expense' },
  { id: 'local-home', name: 'خانه', kind: 'expense' }, { id: 'local-health', name: 'درمان', kind: 'expense' },
  { id: 'local-other-expense', name: 'سایر هزینه‌ها', kind: 'expense' },
  { id: 'local-salary', name: 'حقوق', kind: 'income' }, { id: 'local-other-income', name: 'سایر درآمدها', kind: 'income' },
];

type Tab = 'home' | 'transactions' | 'family' | 'settings';

function Root() {
  const { colors, resolved } = useTheme();
  const { t, isRTL } = useI18n();
  // Vazirmatn from @expo-google-fonts/vazirmatn (no font binaries in git).
  const [fontsLoaded] = useFonts({ Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_700Bold });
  const repoRef = useRef<Repository | null>(null);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [tab, setTab] = useState<Tab>('home');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [authOpen, setAuthOpen] = useState(false); // login/register opened from local-mode Settings
  const isLocal = !!user?.local;
  const backgroundAt = useRef<number | null>(null);

  const refreshLocal = useCallback(async () => {
    const repo = repoRef.current; if (!repo) return;
    setTransactions(await repo.listTransactions());
    const cats = await repo.listCategories();
    if (cats.length) setCategories(cats);
  }, []);

  const refreshFamily = useCallback(async () => {
    try {
      const fam = await api.myFamily();
      setFamily(fam);
      setMembers(fam ? await api.familyMembers().catch(() => []) : []);
      if (!fam) setTab((t) => (t === 'family' ? 'home' : t));
    } catch { /* offline: keep last known family state */ }
  }, []);

  const sync = useCallback(async () => {
    const repo = repoRef.current; if (!repo) return;
    if (!(await loadTokens())) return; // local mode: no account, no API calls
    await syncNow(repo);
    await refreshLocal();
  }, [refreshLocal]);

  const bootstrap = useCallback(async (authedUser: User) => {
    setAuthOpen(false);
    setUser(authedUser);
    await refreshLocal();
    // Best-effort server refresh; the app stays fully usable offline if this fails.
    try {
      const repo = repoRef.current;
      if (repo) {
        for (const cat of await api.categories()) await repo.upsertCategory(cat);
        for (const tx of await api.transactions()) await repo.upsertTransaction(normalizeTransaction(tx));
      }
      await sync();
    } catch { /* offline-first */ }
    await refreshFamily();
    await refreshLocal();
  }, [refreshFamily, refreshLocal, sync]);

  /** Enter fully-offline local mode: persisted profile, zero API calls. */
  const enterLocalMode = useCallback(async (name: string) => {
    const profile = await ensureLocalProfile(name);
    setFamily(null); setMembers([]); setTab('home'); setAuthOpen(false);
    setUser(localProfileToUser(profile, t('localUserName')));
    await refreshLocal();
  }, [refreshLocal, t]);

  useEffect(() => {
    (async () => {
      repoRef.current = await createRepository();
      // One-time migration: amounts used to be stored in toman; now the stored
      // minor unit is the rial (see src/lib/currency.ts). Multiply local rows
      // by 10 and mark dirty so sync pushes the converted values to the server.
      if (!(await AsyncStorage.getItem('cibim.amountUnitV2'))) {
        const repo = repoRef.current;
        for (const tx of await repo.listTransactions()) {
          await repo.upsertTransaction({ ...tx, amount: tx.amount * 10, dirty: true, updated_at: new Date().toISOString() });
        }
        await AsyncStorage.setItem('cibim.amountUnitV2', 'rial');
      }
      await refreshLocal();
      let authed = false;
      if (await loadTokens()) {
        try { await bootstrap(await api.me()); authed = true; } catch { await clearTokens(); }
      }
      if (!authed) {
        const profile = await loadLocalProfile();
        if (profile) setUser(localProfileToUser(profile, t('localUserName')));
      }
      if (await hasPin()) setLocked(true);
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'background' || state === 'inactive') backgroundAt.current = Date.now();
      else if (state === 'active' && backgroundAt.current) {
        const away = Date.now() - backgroundAt.current;
        backgroundAt.current = null;
        if (away >= LOCK_TIMEOUT_MS && (await hasPin())) setLocked(true);
      }
    });
    return () => sub.remove();
  }, []);

  const addTransaction = async (input: QuickAddInput) => {
    const repo = repoRef.current; if (!repo || !user) return;
    const now = new Date().toISOString();
    // Local-first: client UUID + updated_at, marked dirty until sync push succeeds.
    await repo.upsertTransaction({
      id: uuid(), ...input, occurred_at: now, updated_at: now,
      user_id: user.id, deleted: false, dirty: true,
    });
    setQuickAddOpen(false);
    await refreshLocal();
    sync().catch(() => {});
  };

  const deleteTransaction = async (tx: Transaction) => {
    const repo = repoRef.current; if (!repo) return;
    await repo.upsertTransaction({ ...tx, deleted: true, dirty: true, updated_at: new Date().toISOString() });
    await refreshLocal();
    sync().catch(() => {});
  };

  if (!ready || !fontsLoaded) {
    return <AmbientBackground><View style={styles.center}><ActivityIndicator color={colors.accent} /></View></AmbientBackground>;
  }
  if (locked) {
    return (<AmbientBackground><StatusBar style="light" /><LockScreen onUnlock={() => setLocked(false)} /></AmbientBackground>);
  }
  if (!user || authOpen) {
    return (<AmbientBackground><StatusBar style="light" />
      <AuthScreen onAuthed={(u) => { bootstrap(u).catch(() => {}); }}
        onContinueLocal={user ? undefined : (name) => { enterLocalMode(name).catch(() => {}); }}
        onCancel={user ? () => setAuthOpen(false) : undefined} /></AmbientBackground>);
  }

  // Family tab exists ONLY if the user belongs to a family; settings always
  // stays (Stitch's stats slot). With family: 5 slots around the center +.
  const icons: Record<Tab, string> = { home: '⌂', transactions: '▤', family: '👥︎', settings: '⚙' };
  const tabs: { key: Tab; label: string }[] = [
    { key: 'home', label: t('home') }, { key: 'transactions', label: t('transactions') },
    ...(family ? [{ key: 'family' as Tab, label: t('family') }] : []),
    { key: 'settings', label: t('settings') },
  ];

  const half = Math.ceil(tabs.length / 2);
  const tabItem = (tb: { key: Tab; label: string }) => (
    <Pressable key={tb.key} onPress={() => setTab(tb.key)} style={styles.tabItem} accessibilityRole="button" accessibilityLabel={tb.label}>
      <Text style={{ fontSize: 20, lineHeight: 24, color: tab === tb.key ? palette.goldBright : 'rgba(255,255,255,0.65)' }}>{icons[tb.key]}</Text>
      <Text style={[typography.caption, { fontSize: 12, lineHeight: 16, color: tab === tb.key ? palette.goldBright : 'rgba(255,255,255,0.65)' }]} numberOfLines={1}>{tb.label}</Text>
    </Pressable>
  );
  return (
    <AmbientBackground>
      <StatusBar style="light" />
      <View style={{ flex: 1, paddingBottom: 108 }}>
      <FadeSlideIn key={tab}>
        {tab === 'home' && (
          <HomeScreen user={user} transactions={transactions} categories={categories}
            onOpenSettings={() => setTab('settings')} onOpenTransactions={() => setTab('transactions')} />
        )}
        {tab === 'transactions' && <TransactionsScreen transactions={transactions} categories={categories} onDelete={deleteTransaction} showPendingSync={!isLocal} />}
        {tab === 'family' && family && <FamilyScreen family={family} members={members} transactions={transactions} categories={categories} />}
        {tab === 'settings' && (
          <SettingsScreen user={user} family={family}
            onCreateFamily={async (name) => { await api.createFamily(name); await refreshFamily(); }}
            onJoinFamily={async (code) => { await api.joinFamily(code); await refreshFamily(); }}
            onSync={sync}
            onLogin={() => setAuthOpen(true)}
            onSaveLocalName={async (name) => {
              const profile = await loadLocalProfile(); if (!profile) return;
              const updated = { ...profile, name }; await saveLocalProfile(updated);
              setUser(localProfileToUser(updated, t('localUserName')));
            }}
            onExitLocalMode={async () => { await clearLocalProfile(); setUser(null); setFamily(null); setTab('home'); }}
            onLogout={async () => {
              await clearTokens(); setFamily(null); setTab('home');
              const profile = await loadLocalProfile();
              setUser(profile ? localProfileToUser(profile, t('localUserName')) : null);
            }} />
        )}
      </FadeSlideIn>
      </View>
      <View style={styles.tabBarWrap}>
        <Glass strong style={styles.tabBarGlass}>{null}</Glass>
        <View style={[styles.tabBarRow, { direction: isRTL ? 'rtl' : 'ltr' }]}>
          {tabs.slice(0, half).map(tabItem)}
          <PressableScale onPress={() => setQuickAddOpen(true)} style={styles.fabWrap} accessibilityRole="button" accessibilityLabel={t('addTransaction')}>
            <LinearGradient colors={[palette.crimson, palette.navy]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={styles.fab}>
              <Text style={{ color: '#fff', fontSize: 28, lineHeight: 32 }}>+</Text>
            </LinearGradient>
          </PressableScale>
          {tabs.slice(half).map(tabItem)}
        </View>
      </View>
      <QuickAddModal visible={quickAddOpen} categories={categories} hasFamily={!!family}
        onClose={() => setQuickAddOpen(false)} onSubmit={addTransaction} />
    </AmbientBackground>
  );
}

export default function App() {
  return <I18nProvider><CurrencyProvider><ThemeProvider><Root /></ThemeProvider></CurrencyProvider></I18nProvider>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabBarWrap: { position: 'absolute', bottom: 20, start: 16, end: 16, height: 76 },
  tabBarGlass: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderRadius: 999 },
  tabBarRow: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 6 },
  fabWrap: { transform: [{ translateY: -14 }], marginHorizontal: 6 },
  fab: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', shadowColor: palette.goldBright, shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 10 },
});
