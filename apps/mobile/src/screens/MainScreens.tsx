import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Category, Family, FamilyMember, Scope, Transaction, TransactionKind, User } from '../api/types';
import { AmbientBackground, BodyText, Button, Card, Chip, ChipRow, CurrencyPicker, ErrorText, Field, Glass, Label, LanguagePicker, LogoMark, Money, Screen, SectionTitle, useDir } from '../components/ui';
import { palette } from '../theme/tokens';
import { categoryLabel, localizeError, useI18n, type Locale } from '../i18n';
import { currentMonthLabel, formatDate, formatMoney, isInCurrentMonth, parseAmountToMinor } from '../lib/format';
import { convertMinor } from '../lib/currency';
import { useCurrency } from '../lib/CurrencyContext';
import { biometricAvailable, biometricEnabled, hasPin, isValidPin, removePin, setBiometricEnabled, setPin, verifyPin } from '../lib/appLock';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing, typography, type ThemePreference } from '../theme/tokens';
import { Animated, FadeIn, ListItemIn } from '../components/Animated';

export function totals(txs: Transaction[], locale: Locale) {
  const month = txs.filter((t) => isInCurrentMonth(t.occurred_at, locale));
  const income = month.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = month.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, expense, balance: income - expense };
}

function TotalsCard({ txs }: { txs: Transaction[] }) {
  const { colors } = useTheme(); const { t, locale } = useI18n(); const { direction, text } = useDir();
  const { currency, def, secondaryDef } = useCurrency();
  const sums = totals(txs, locale);
  const money = (n: number) => formatMoney(n, locale, currency, t(def.nameKey));
  const Stat = ({ label, value, color, arrow }: { label: string; value: string; color: string; arrow: string }) => (
    <Glass strong style={{ flex: 1, borderRadius: radius.pill, paddingVertical: 12, paddingHorizontal: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, direction }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
          <Text style={{ color: '#fff', fontSize: 16 }}>{arrow}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[typography.caption, text, { color: colors.muted }]}>{label}</Text>
          <Text style={[typography.bodyMedium, text, { color }]}>{value}</Text>
        </View>
      </View>
    </Glass>
  );
  return (
    <Card style={{ borderRadius: radius.xl, padding: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', direction }}>
        <Label>{currentMonthLabel(locale)}</Label>
        {!!secondaryDef && <View style={{ backgroundColor: 'rgba(8,26,61,0.65)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5, borderWidth: 1, borderColor: colors.glassBorder }}>
          <Text style={[typography.caption, { color: palette.goldBright }]}>{def.code} / {secondaryDef.code}</Text></View>}
      </View>
      <Money amountMinor={sums.balance} prominent />
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <View style={{ flexDirection: 'row', gap: spacing.md, direction }}>
        <Stat label={t('income')} value={money(sums.income)} color={colors.income} arrow="↓" />
        <Stat label={t('expense')} value={money(sums.expense)} color={colors.danger} arrow="↑" />
      </View>
    </Card>
  );
}

export function HomeScreen({ user, transactions }: { user: User; transactions: Transaction[] }) {
  const showPendingSync = !user.local;
  const { t } = useI18n();
  const personal = transactions.filter((tx) => tx.scope === 'personal');
  const { direction } = useDir();
  return (
    <Screen header={(
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, direction }}>
        <Glass strong style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', padding: 0 }}><LogoMark size={40} /></Glass>
        <View style={{ flex: 1 }}>
          <Text style={[typography.heading, { color: '#fff' }]}>{user.name === t('localUserName') ? t('appName') : t('greeting', { name: user.name })}</Text>
          <Label>{t('tagline')}</Label>
        </View>
      </View>)}>
      <TotalsCard txs={personal} />
      <SectionTitle>{t('recentPersonal')}</SectionTitle>
      <TransactionList transactions={personal.slice(0, 5)} categories={[]} showPendingSync={showPendingSync} />
    </Screen>
  );
}

export function TransactionList({ transactions, categories, onDelete, showPendingSync = true }: {
  transactions: Transaction[]; categories: Category[]; onDelete?: (tx: Transaction) => void;
  /** False in local (no-account) mode, where nothing is queued for a server. */
  showPendingSync?: boolean;
}) {
  const { colors } = useTheme(); const { t, locale } = useI18n(); const { direction } = useDir();
  const catLabel = (id: string | null) => {
    const cat = categories.find((c) => c.id === id);
    return cat ? categoryLabel(t, cat) : undefined;
  };
  if (!transactions.length) return <Card style={{ alignItems: 'center', paddingVertical: 36 }}><LogoMark size={64} /><BodyText muted>{t('noTransactions')}</BodyText></Card>;
  return (
    <FlatList data={transactions} keyExtractor={(tx) => tx.id}
      renderItem={({ item, index }) => (
        <ListItemIn index={index}>
        <Pressable onLongPress={() => onDelete?.(item)}>
        <Glass style={[styles.txRow, { direction }]}>
          <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: item.kind === 'income' ? 'rgba(74,222,128,0.20)' : 'rgba(176,30,50,0.35)' }}>
            <Text style={[typography.bodyMedium, { color: item.kind === 'income' ? colors.income : colors.danger }]}>{item.kind === 'income' ? '↓' : '↑'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <BodyText>{item.note || catLabel(item.category_id) || (item.kind === 'income' ? t('income') : t('expense'))}</BodyText>
            <Label>{[catLabel(item.category_id), formatDate(item.occurred_at, locale), showPendingSync && item.dirty ? t('pendingSync') : ''].filter(Boolean).join(' · ')}</Label>
          </View>
          <Money amountMinor={item.amount} sign={item.kind === 'income' ? '+' : '−'} color={item.kind === 'income' ? colors.income : colors.danger} />
        </Glass></Pressable>
        </ListItemIn>
      )} />
  );
}

export function TransactionsScreen({ transactions, categories, onDelete, showPendingSync = true }: {
  transactions: Transaction[]; categories: Category[]; onDelete: (tx: Transaction) => void; showPendingSync?: boolean;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<'all' | TransactionKind>('all');
  const shown = filter === 'all' ? transactions : transactions.filter((tx) => tx.kind === filter);
  return (
    <Screen title={t('transactions')}>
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
  const familyTxs = transactions.filter((tx) => tx.scope === 'family');
  return (
    <Screen title={family.name}>
      <TotalsCard txs={familyTxs} />
      {!!family.invite_code && <Card><Label>{t('inviteCode')}</Label><BodyText>{family.invite_code}</BodyText></Card>}
      <Label>{t('members')}</Label>
      {members.map((m) => <BodyText key={m.id}>{m.name}{m.email ? ` · ${m.email}` : ''}</BodyText>)}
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
    <Screen title={t('settings')}>
      <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {isLocal ? (
          <Card>
            <Label>{t('localModeTitle')}</Label>
            <BodyText muted>{t('localModeText')}</BodyText>
            <Field placeholder={t('name')} value={localName} onChangeText={setLocalName} />
            {!!onSaveLocalName && <Button title={t('saveName')} ghost onPress={() => run(() => onSaveLocalName(localName.trim()))} />}
            {!!onLogin && <Button title={t('loginRegisterLater')} onPress={onLogin} />}
          </Card>
        ) : (
          <Card><Label>{t('account')}</Label><BodyText>{user.name}</BodyText><BodyText muted>{user.email}</BodyText></Card>
        )}
        <Card><LanguagePicker /></Card>
        <Card><CurrencyPicker /></Card>
        <AppLockSettings />
        <Card>
          <Label>{t('appearance')}</Label>
          <ChipRow>{themes.map((th) => <Chip key={th.key} title={th.label} selected={preference === th.key} onPress={() => setPreference(th.key)} />)}</ChipRow>
        </Card>
        {!isLocal && (family ? (
          <Card><Label>{t('family')}</Label><BodyText>{family.name}</BodyText>{!!family.invite_code && <BodyText muted>{t('inviteCodeShort')}: {family.invite_code}</BodyText>}</Card>
        ) : (
          <Card>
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
    <Card>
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
          <Text style={[typography.heading, { textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr', color: colors.text }]}>{t('addTransaction')}</Text>
          <ChipRow>
            <Chip title={t('expense')} selected={kind === 'expense'} onPress={() => setKind('expense')} />
            <Chip title={t('income')} selected={kind === 'income'} onPress={() => setKind('income')} />
            {hasFamily && <Chip title={t('familyScope')} selected={scope === 'family'} onPress={() => setScope(scope === 'family' ? 'personal' : 'family')} />}
          </ChipRow>
          <Field placeholder={t('amountIn', { currency: t(def.nameKey) })} value={amount} onChangeText={setAmount} keyboardType="numeric" autoFocus />
          {(() => { const parsed = parseAmountToMinor(amount, currency);
            return parsed && secondary && secondaryDef && effectiveRate
              ? <Label>{`≈ ${formatMoney(convertMinor(parsed, currency, secondary, effectiveRate), locale, secondary, t(secondaryDef.nameKey))}`}</Label> : null; })()}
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
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, gap: spacing.md, marginBottom: 12, borderRadius: radius.lg },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(4,10,28,0.45)' },
  modalSheet: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
});
