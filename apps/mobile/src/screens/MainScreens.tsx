import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Category, Family, FamilyMember, Scope, Transaction, TransactionKind, User } from '../api/types';
import { AmbientBackground, BodyText, Button, Card, Chip, ChipRow, CurrencyPicker, ErrorText, Field, Glass, Label, LanguagePicker, LogoMark, Screen, useDir } from '../components/ui';
import { palette } from '../theme/tokens';
import { categoryLabel, localizeError, useI18n, type Locale } from '../i18n';
import { currentMonthLabel, formatDate, formatMoney, isInCurrentMonth, parseAmountToMinor } from '../lib/format';
import { convertMinor } from '../lib/currency';
import { useCurrency } from '../lib/CurrencyContext';
import { biometricAvailable, biometricEnabled, hasPin, isValidPin, removePin, setBiometricEnabled, setPin, verifyPin } from '../lib/appLock';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography, type ThemePreference } from '../theme/tokens';
import { Animated, FadeIn, ListItemIn, PressableScale } from '../components/Animated';
import { LinearGradient } from 'expo-linear-gradient';

/** Stitch chip codes: toman reads IRT there, other currencies keep their code. */
const displayCode = (code: string) => (code === 'TOMAN' ? 'IRT' : code);

export function totals(txs: Transaction[], locale: Locale) {
  const month = txs.filter((t) => isInCurrentMonth(t.occurred_at, locale));
  const income = month.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = month.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

function TotalsCard({ txs }: { txs: Transaction[] }) {
  const { colors } = useTheme(); const { t, locale, isRTL } = useI18n(); const { direction, text } = useDir();
  const { currency, def, secondary, secondaryDef, effectiveRate } = useCurrency();
  const sums = totals(txs, locale);
  const bare = (n: number) => formatMoney(n, locale, currency, '', false);
  const secondaryText = secondary && secondaryDef && effectiveRate
    ? `≈ ${sums.balance < 0 ? '−' : ''}${formatMoney(convertMinor(Math.abs(sums.balance), currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}`
    : null;
  const Stat = ({ label, value, color, disc, arrow }: { label: string; value: string; color: string; disc: string; arrow: string }) => (
    <View style={{ flex: 1, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: 'rgba(8,26,61,0.72)', borderWidth: 1, borderColor: colors.glassBorder }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, direction }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: disc }}>
          <Text style={{ color, fontSize: 16, fontWeight: '700' }}>{arrow}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, text, { color: colors.muted }]} numberOfLines={1}>{label}</Text>
          <Text style={[typography.bodyMedium, text, { color }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        </View>
      </View>
    </View>
  );
  return (
    <Card style={{ borderRadius: 34, padding: 24, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', direction }}>
        <Text style={[typography.label, text, { color: colors.muted }]}>{t('totalBalance')}</Text>
        <View style={{ backgroundColor: 'rgba(8,26,61,0.72)', borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1, borderColor: colors.glassBorder }}>
          <Text style={{ fontFamily: 'monospace', fontSize: 13, letterSpacing: 1, color: palette.goldBright }}>
            {displayCode(def.code)}{secondaryDef ? ` / ${displayCode(secondaryDef.code)}` : ''}
          </Text>
        </View>
      </View>
      <Text style={[typography.amount, { fontSize: 44, lineHeight: 58, textAlign: 'center', color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {bare(sums.balance)}
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', direction }}>
        <Text style={[typography.bodyMedium, text, { color: palette.goldBright }]}>{t(def.nameKey)}</Text>
        {!!secondaryText && (
          <Text style={[typography.caption, { color: colors.muted, textAlign: isRTL ? 'left' : 'right' }]} numberOfLines={1}>{secondaryText}</Text>
        )}
      </View>
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <View style={{ flexDirection: 'row', gap: 12, direction }}>
        <Stat label={t('monthIncome')} value={`+${bare(sums.income)}`} color={colors.income} disc="#0B5C36" arrow="↓" />
        <Stat label={t('monthExpense')} value={`−${bare(sums.expense)}`} color={colors.danger} disc="#6E1220" arrow="↑" />
      </View>
    </Card>
  );
}

/**
 * Monthly spending cap derived from this month's income (no budget feature
 * exists yet): shown only when income > 0 so nothing is invented.
 */
function BudgetCard({ txs }: { txs: Transaction[] }) {
  const { colors } = useTheme(); const { t, locale } = useI18n(); const { direction, text } = useDir();
  const { currency, def } = useCurrency();
  const { income, expense } = totals(txs, locale);
  if (income <= 0) return null;
  const ratio = Math.min(expense / income, 1);
  let pct: string;
  try {
    pct = new Intl.NumberFormat(locale === 'az-Arab' ? 'fa' : locale, { maximumFractionDigits: 0 }).format(Math.round(ratio * 100));
  } catch { pct = String(Math.round(ratio * 100)); }
  const bare = (n: number) => formatMoney(n, locale, currency, '', false);
  return (
    <Card style={{ borderRadius: 28, padding: 20, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', direction }}>
        <Text style={[typography.bodyMedium, text, { color: colors.text }]}>{t('monthlyBudgetCap')}</Text>
        <Text style={[typography.bodyMedium, { color: palette.goldBright }]}>{t('percentSpent', { percent: pct })}</Text>
      </View>
      <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', direction }}>
        <LinearGradient colors={[colors.income, palette.goldBright, palette.crimson]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 0 }}
          style={{ width: `${Math.round(ratio * 100)}%`, height: '100%', borderRadius: radius.pill }} />
      </View>
      <Text style={[typography.caption, { color: colors.muted, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit>
        {t('budgetRemaining', { remaining: bare(Math.max(income - expense, 0)), cap: bare(income), currency: t(def.nameKey) })}
      </Text>
    </Card>
  );
}

export function HomeScreen({ user, transactions, categories = [], onOpenSettings, onOpenTransactions }: {
  user: User; transactions: Transaction[]; categories?: Category[];
  onOpenSettings?: () => void; onOpenTransactions?: () => void;
}) {
  const showPendingSync = !user.local;
  const { t } = useI18n();
  const { colors } = useTheme();
  const personal = transactions.filter((tx) => tx.scope === 'personal');
  const { direction, text } = useDir();
  const circle = { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 0 } as const;
  return (
    <Screen header={(
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, direction }}>
        <Glass strong style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', padding: 0 }}><LogoMark size={34} /></Glass>
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={[typography.heading, text, { color: colors.text }]} numberOfLines={1}>{t('appName')}</Text>
          <Text style={[typography.caption, text, { color: colors.muted }]} numberOfLines={1}>{t('personalAccount')} • {user.name}</Text>
        </View>
        <Glass strong style={circle}><Text style={{ color: colors.text, fontSize: 17 }}>{'🔔︎'}</Text></Glass>
        <PressableScale onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel={t('settings')}>
          <Glass strong style={circle}><Text style={{ color: colors.text, fontSize: 18 }}>⚙</Text></Glass>
        </PressableScale>
      </View>)}>
      <TotalsCard txs={personal} />
      <BudgetCard txs={personal} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', direction }}>
        <Text style={[typography.heading, text, { color: colors.text }]}>{t('recentTransactions')}</Text>
        {!!onOpenTransactions && (
          <Pressable onPress={onOpenTransactions} hitSlop={8} accessibilityRole="button">
            <Text style={[typography.label, { color: palette.goldBright }]}>{t('viewAll')}</Text>
          </Pressable>
        )}
      </View>
      <TransactionList transactions={personal.slice(0, 5)} categories={categories} showPendingSync={showPendingSync} />
    </Screen>
  );
}

export function TransactionList({ transactions, categories, onDelete, showPendingSync = true }: {
  transactions: Transaction[]; categories: Category[]; onDelete?: (tx: Transaction) => void;
  /** False in local (no-account) mode, where nothing is queued for a server. */
  showPendingSync?: boolean;
}) {
  const { colors } = useTheme(); const { t, locale, isRTL } = useI18n(); const { direction, text } = useDir();
  const { currency, secondary, secondaryDef, effectiveRate } = useCurrency();
  const catLabel = (id: string | null) => {
    const cat = categories.find((c) => c.id === id);
    return cat ? categoryLabel(t, cat) : undefined;
  };
  const glyph = (tx: Transaction) => {
    const id = tx.category_id ?? '';
    if (/food|supermarket/.test(id)) return '♨';
    if (/transport/.test(id)) return '➤';
    if (/home|bills/.test(id)) return '⌂';
    if (/health/.test(id)) return '✚';
    if (/salary/.test(id)) return '◈';
    if (/cloth/.test(id)) return '♧';
    if (/entertain/.test(id)) return '♪';
    if (/education/.test(id)) return '✎';
    return tx.kind === 'income' ? '↓' : '↑';
  };
  if (!transactions.length) return (
    <Card style={{ alignItems: 'center', borderRadius: 28, paddingVertical: 28, paddingHorizontal: 20, gap: 10 }}>
      <LogoMark size={44} />
      <Text style={[typography.body, { color: colors.muted, textAlign: 'center' }]}>{t('noTransactions')}</Text>
    </Card>
  );
  return (
    <FlatList data={transactions} keyExtractor={(tx) => tx.id} style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 8 }} showsVerticalScrollIndicator={false}
      renderItem={({ item, index }) => {
        const color = item.kind === 'income' ? colors.income : colors.danger;
        const secondaryText = secondary && secondaryDef && effectiveRate
          ? `≈ ${formatMoney(convertMinor(item.amount, currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}`
          : null;
        return (
        <ListItemIn index={index}>
        <Pressable onLongPress={() => onDelete?.(item)}>
        <Glass style={[styles.txRow, { direction }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,26,61,0.75)', borderWidth: 1, borderColor: colors.glassBorder }}>
            <Text style={{ fontSize: 19, color }}>{glyph(item)}</Text>
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={[typography.bodyMedium, text, { color: colors.text }]} numberOfLines={1}>
              {item.note || catLabel(item.category_id) || (item.kind === 'income' ? t('income') : t('expense'))}
            </Text>
            <Text style={[typography.caption, text, { color: colors.muted }]} numberOfLines={1}>
              {[catLabel(item.category_id), formatDate(item.occurred_at, locale), showPendingSync && item.dirty ? t('pendingSync') : ''].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View>
            <Text style={[typography.bodyMedium, { color, textAlign: isRTL ? 'left' : 'right' }]} numberOfLines={1}>
              {item.kind === 'income' ? '+' : '−'}{formatMoney(item.amount, locale, currency, '', false)}
            </Text>
            {!!secondaryText && (
              <Text style={[typography.caption, { color: colors.muted, textAlign: isRTL ? 'left' : 'right' }]} numberOfLines={1}>{secondaryText}</Text>
            )}
          </View>
        </Glass></Pressable>
        </ListItemIn>
        );
      }} />
  );
}

export function TransactionsScreen({ transactions, categories, onDelete, showPendingSync = true }: {
  transactions: Transaction[]; categories: Category[]; onDelete: (tx: Transaction) => void; showPendingSync?: boolean;
}) {
  const { t, locale } = useI18n();
  const [filter, setFilter] = useState<'all' | TransactionKind>('all');
  const shown = filter === 'all' ? transactions : transactions.filter((tx) => tx.kind === filter);
  let count = String(shown.length);
  try { count = new Intl.NumberFormat(locale === 'az-Arab' ? 'fa' : locale).format(shown.length); } catch { /* keep latin digits */ }
  return (
    <Screen title={t('transactions')} subtitle={`${count} ${t('transactions')} • ${currentMonthLabel(locale)}`}>
      <ChipRow>
        <Chip title={t('transactions')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip title={t('income')} selected={filter === 'income'} onPress={() => setFilter('income')} />
        <Chip title={t('expense')} selected={filter === 'expense'} onPress={() => setFilter('expense')} />
      </ChipRow>
      <Label>{t('deleteHint')}</Label>
      <TransactionList transactions={shown} categories={categories} onDelete={onDelete} showPendingSync={showPendingSync} />
    </Screen>
  );
}

/** Rendered ONLY when the user belongs to a family (enforced by App tab logic). */
export function FamilyScreen({ family, members, transactions, categories }: {
  family: Family; members: FamilyMember[]; transactions: Transaction[]; categories: Category[];
}) {
  const { t } = useI18n();
  const { direction } = useDir();
  const familyTxs = transactions.filter((tx) => tx.scope === 'family');
  return (
    <Screen title={family.name} subtitle={t('family')}>
      <TotalsCard txs={familyTxs} />
      <BudgetCard txs={familyTxs} />
      {!!family.invite_code && <Card style={{ borderRadius: 28, padding: 20 }}><Label>{t('inviteCode')}</Label><BodyText>{family.invite_code}</BodyText></Card>}
      <Label>{t('members')}</Label>
      {members.map((m) => (
        <Glass key={m.id} style={{ borderRadius: 20, paddingVertical: 12, paddingHorizontal: 16, direction }}>
          <BodyText>{m.name}{m.email ? ` · ${m.email}` : ''}</BodyText>
        </Glass>
      ))}
      <Label>{t('familyTransactions')}</Label>
      <TransactionList transactions={familyTxs} categories={categories} />
    </Screen>
  );
}

export function SettingsScreen({ user, family, onCreateFamily, onJoinFamily, onSync, onLogout, onLogin, onSaveLocalName, onExitLocalMode }: {
  user: User; family: Family | null;
  onCreateFamily: (name: string) => Promise<void>; onJoinFamily: (code: string) => Promise<void>;
  onSync: () => Promise<void>; onLogout: () => void;
  /** Local mode only: open login/register (sync/family become available after). */
  onLogin?: () => void;
  onSaveLocalName?: (name: string) => Promise<void>;
  onExitLocalMode?: () => void;
}) {
  const isLocal = !!user.local;
  const [localName, setLocalName] = useState(user.name);
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();
  const [familyName, setFamilyName] = useState(''); const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(null); try { await fn(); } catch (e) { setError(localizeError(t, e)); } finally { setBusy(false); } };
  const themes: { key: ThemePreference; label: string }[] = [
    { key: 'light', label: t('themeLight') }, { key: 'dark', label: t('themeDark') }, { key: 'auto', label: t('themeAuto') },
  ];
  return (
    <Screen title={t('settings')} subtitle={t('appName')}>
      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {isLocal ? (
          <Card style={{ borderRadius: 28, padding: 20 }}>
            <Label>{t('localModeTitle')}</Label>
            <BodyText muted>{t('localModeText')}</BodyText>
            <Field placeholder={t('name')} value={localName} onChangeText={setLocalName} />
            {!!onSaveLocalName && <Button title={t('saveName')} ghost onPress={() => run(() => onSaveLocalName(localName.trim()))} />}
            {!!onLogin && <Button title={t('loginRegisterLater')} onPress={onLogin} />}
          </Card>
        ) : (
          <Card style={{ borderRadius: 28, padding: 20 }}><Label>{t('account')}</Label><BodyText>{user.name}</BodyText><BodyText muted>{user.email}</BodyText></Card>
        )}
        <Card style={{ borderRadius: 28, padding: 20 }}><LanguagePicker /></Card>
        <Card style={{ borderRadius: 28, padding: 20 }}><CurrencyPicker /></Card>
        <AppLockSettings />
        <Card style={{ borderRadius: 28, padding: 20 }}>
          <Label>{t('appearance')}</Label>
          <ChipRow>{themes.map((th) => <Chip key={th.key} title={th.label} selected={preference === th.key} onPress={() => setPreference(th.key)} />)}</ChipRow>
        </Card>
        {!isLocal && (family ? (
          <Card style={{ borderRadius: 28, padding: 20 }}><Label>{t('family')}</Label><BodyText>{family.name}</BodyText>{!!family.invite_code && <BodyText muted>{t('inviteCodeShort')}: {family.invite_code}</BodyText>}</Card>
        ) : (
          <Card style={{ borderRadius: 28, padding: 20 }}>
            <Label>{t('family')}</Label>
            <BodyText muted>{t('noFamilyText')}</BodyText>
            <Field placeholder={t('familyName')} value={familyName} onChangeText={setFamilyName} />
            <Button title={t('createFamily')} loading={busy} onPress={() => run(() => onCreateFamily(familyName.trim()))} />
            <Field placeholder={t('inviteCodeShort')} value={inviteCode} onChangeText={setInviteCode} autoCapitalize="none" />
            <Button title={t('joinFamily')} ghost loading={busy} onPress={() => run(() => onJoinFamily(inviteCode.trim()))} />
          </Card>
        ))}
        <ErrorText message={error} />
        {!isLocal && <Button title={t('sync')} ghost loading={busy} onPress={() => run(onSync)} />}
        {isLocal
          ? (!!onExitLocalMode && <Button title={t('exitLocalMode')} ghost onPress={onExitLocalMode} />)
          : <Button title={t('logout')} ghost onPress={onLogout} />}
      </ScrollView>
    </Screen>
  );
}


/** App-lock settings: set/change/remove PIN, optional biometric unlock. */
export function AppLockSettings() {
  const { t } = useI18n();
  const [pinExists, setPinExists] = useState(false);
  const [bioOn, setBioOn] = useState(false);
  const [bioAvail, setBioAvail] = useState(false);
  const [current, setCurrent] = useState(''); const [next, setNext] = useState(''); const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState<string | null>(null); const [error, setError] = useState<string | null>(null);
  const refresh = async () => {
    setPinExists(await hasPin()); setBioOn(await biometricEnabled()); setBioAvail(await biometricAvailable());
  };
  useEffect(() => { refresh(); }, []);
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 8);
  const save = async () => {
    setError(null); setMsg(null);
    if (pinExists && !(await verifyPin(current))) { setError(t('pinWrong')); return; }
    if (!isValidPin(next)) { setError(t('pinTooShort')); return; }
    if (next !== confirm) { setError(t('pinMismatch')); return; }
    await setPin(next); setCurrent(''); setNext(''); setConfirm(''); setMsg(t('pinSetDone')); refresh();
  };
  const remove = async () => {
    setError(null); setMsg(null);
    if (!(await verifyPin(current))) { setError(t('pinWrong')); return; }
    await removePin(); setCurrent(''); setMsg(t('pinRemovedDone')); refresh();
  };
  return (
    <Card style={{ borderRadius: 28, padding: 20 }}>
      <Label>{t('appLock')}</Label>
      {pinExists && <Field placeholder={t('currentPin')} value={current} onChangeText={(v) => setCurrent(digits(v))} keyboardType="number-pad" secureTextEntry />}
      <Field placeholder={t('newPin')} value={next} onChangeText={(v) => setNext(digits(v))} keyboardType="number-pad" secureTextEntry />
      <Field placeholder={t('confirmPin')} value={confirm} onChangeText={(v) => setConfirm(digits(v))} keyboardType="number-pad" secureTextEntry />
      <Button title={pinExists ? t('changePin') : t('setPin')} onPress={save} />
      {pinExists && bioAvail && (
        <Chip title={t('enableBiometric')} selected={bioOn}
          onPress={async () => { await setBiometricEnabled(!bioOn); refresh(); }} />
      )}
      {pinExists && <Button title={t('removePin')} ghost onPress={remove} />}
      {!!msg && <BodyText muted>{msg}</BodyText>}
      <ErrorText message={error} />
      <Label>{t('lockHint')}</Label>
    </Card>
  );
}

export interface QuickAddInput { amount: number; kind: TransactionKind; category_id: string | null; note: string; scope: Scope; }
export function QuickAddModal({ visible, categories, hasFamily, onClose, onSubmit }: {
  visible: boolean; categories: Category[]; hasFamily: boolean;
  onClose: () => void; onSubmit: (input: QuickAddInput) => void;
}) {
  const { colors } = useTheme(); const { t, isRTL, locale } = useI18n(); const { currency, def, secondary, secondaryDef, effectiveRate } = useCurrency();
  const [amount, setAmount] = useState(''); const [kind, setKind] = useState<TransactionKind>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null); const [note, setNote] = useState('');
  const [scope, setScope] = useState<Scope>('personal'); const [error, setError] = useState<string | null>(null);
  const visibleCats = useMemo(() => categories.filter((c) => !c.kind || c.kind === kind), [categories, kind]);
  const submit = () => {
    const parsed = parseAmountToMinor(amount, currency);
    if (!parsed) { setError(t('invalidAmount')); return; }
    onSubmit({ amount: parsed, kind, category_id: categoryId, note: note.trim(), scope: hasFamily ? scope : 'personal' });
    setAmount(''); setNote(''); setError(null);
  };
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(180)} style={styles.modalBackdrop}>
        <AmbientBackground>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Glass strong style={[styles.modalSheet, { direction: isRTL ? 'rtl' : 'ltr' }]}>
          <View style={{ width: 44, height: 5, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.35)', alignSelf: 'center' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', direction: isRTL ? 'rtl' : 'ltr' }}>
            <Text style={[typography.heading, { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr', color: colors.text }]}>{t('addTransaction')}</Text>
            <PressableScale onPress={onClose} accessibilityRole="button" accessibilityLabel={t('cancel')}>
              <Glass style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                <Text style={{ color: colors.text, fontSize: 16 }}>✕</Text>
              </Glass>
            </PressableScale>
          </View>
          <Glass style={{ borderRadius: radius.pill, padding: 4, flexDirection: 'row', direction: isRTL ? 'rtl' : 'ltr' }}>
            {(['expense', 'income'] as TransactionKind[]).map((k) => (
              <Pressable key={k} onPress={() => setKind(k)} style={{ flex: 1 }} accessibilityRole="button">
                {kind === k ? (
                  <LinearGradient colors={[palette.crimson, palette.navy]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }}
                    style={{ borderRadius: radius.pill, paddingVertical: 11, alignItems: 'center' }}>
                    <Text style={[typography.bodyMedium, { color: '#fff' }]}>{t(k)}</Text>
                  </LinearGradient>
                ) : (
                  <View style={{ borderRadius: radius.pill, paddingVertical: 11, alignItems: 'center' }}>
                    <Text style={[typography.bodyMedium, { color: colors.muted }]}>{t(k)}</Text>
                  </View>
                )}
              </Pressable>
            ))}
          </Glass>
          {hasFamily && (
            <ChipRow>
              <Chip title={t('familyScope')} selected={scope === 'family'} onPress={() => setScope(scope === 'family' ? 'personal' : 'family')} />
            </ChipRow>
          )}
          <Field placeholder={t('amountIn', { currency: t(def.nameKey) })} value={amount} onChangeText={setAmount} keyboardType="numeric" autoFocus
            style={{ borderRadius: 24, minHeight: 76, fontSize: 28, lineHeight: 40, fontFamily: typography.amount.fontFamily, textAlign: 'center' }} />
          {(() => { const parsed = parseAmountToMinor(amount, currency);
            return parsed && secondary && secondaryDef && effectiveRate
              ? <Text style={[typography.caption, { color: palette.goldBright, textAlign: 'center' }]}>{`≈ ${formatMoney(convertMinor(parsed, currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}`}</Text> : null; })()}
          <ChipRow>
            {visibleCats.map((c) => <Chip key={c.id} title={categoryLabel(t, c)} selected={categoryId === c.id} onPress={() => setCategoryId(categoryId === c.id ? null : c.id)} />)}
          </ChipRow>
          <Field placeholder={t('noteOptional')} value={note} onChangeText={setNote} />
          <ErrorText message={error} />
          <Button title={t('submit')} onPress={submit} />
          <Button title={t('cancel')} ghost onPress={onClose} />
        </Glass></View></AmbientBackground>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 18, gap: 14, marginBottom: 12, borderRadius: 28 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(4,10,28,0.45)' },
  modalSheet: { borderTopLeftRadius: 34, borderTopRightRadius: 34, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingHorizontal: 20, paddingTop: 14, paddingBottom: spacing.xl, gap: 16 },
});
