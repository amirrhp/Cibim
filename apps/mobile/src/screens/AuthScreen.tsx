import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { api } from '../api/client';
import type { User } from '../api/types';
import { PressableScale } from '../components/Animated';
import { Button, Card, Chip, ChipRow, ErrorText, Field, LanguagePicker, LogoTile, useDir } from '../components/ui';
import { LOCALES, localizeError, useI18n } from '../i18n';
import { palette, radius, spacing, typography } from '../theme/tokens';

const GOLD = palette.goldBright;
/** Tiny drawn gold icons (no icon font / CDN): globe, passkey, mail, bolt. */
function GlobeIcon() {
  return (
    <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: GOLD, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 7, height: 13, borderRadius: 4, borderWidth: 1, borderColor: GOLD }} />
      <View style={{ position: 'absolute', left: 1, right: 1, height: 1, backgroundColor: GOLD }} />
    </View>
  );
}
function PasskeyIcon() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', direction: 'ltr' }}>
      <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: GOLD }} />
      <View style={{ width: 10, height: 2.5, backgroundColor: GOLD, marginLeft: -1 }} />
      <View style={{ width: 2.5, height: 6, backgroundColor: GOLD, marginLeft: -2.5, marginTop: 6 }} />
    </View>
  );
}
function MailIcon() {
  return (
    <View style={{ width: 19, height: 14, borderRadius: 3, borderWidth: 1.8, borderColor: GOLD, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 1, left: -2, width: 12, height: 1.8, backgroundColor: GOLD, transform: [{ rotate: '32deg' }] }} />
      <View style={{ position: 'absolute', top: 1, right: -2, width: 12, height: 1.8, backgroundColor: GOLD, transform: [{ rotate: '-32deg' }] }} />
    </View>
  );
}
function BoltIcon() {
  return <Text style={{ color: GOLD, fontSize: 17, lineHeight: 19, fontFamily: typography.titleMd.fontFamily }}>↯</Text>;
}

export default function AuthScreen({ onAuthed, onContinueLocal, onCancel }: {
  onAuthed: (u: User) => void;
  /** Enter the fully-offline local mode (no account, no server calls). */
  onContinueLocal?: (name: string) => void;
  /** Shown when opened from Settings while already in local mode. */
  onCancel?: () => void;
}) {
  const { t, locale, isRTL } = useI18n();
  const { direction } = useDir();
  const [view, setView] = useState<'options' | 'form'>('options');
  const [showLanguages, setShowLanguages] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null);
  const localeLabel = LOCALES.find((l) => l.code === locale)?.label ?? locale;

  const submit = async () => {
    setLoading(true); setError(null);
    try {
      const user = mode === 'login' ? await api.login(email.trim(), password) : await api.register(email.trim(), password, name.trim());
      onAuthed(user);
    } catch (e) { setError(localizeError(t, e)); }
    finally { setLoading(false); }
  };
  const openForm = () => { setError(null); setView('form'); };

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: 54, paddingHorizontal: spacing.page, paddingBottom: 28, gap: spacing.xl, direction }}
      keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      {/* Top droplet header: language pill + iOS 27 gold pill */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', direction }}>
        <PressableScale onPress={() => setShowLanguages((v) => !v)} accessibilityLabel={t('language')}>
          <LinearGradient colors={['rgba(255,255,255,0.20)', 'rgba(255,255,255,0.06)', 'rgba(217,164,65,0.14)']} locations={[0, 0.52, 1]}
            start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill,
              borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', borderTopColor: 'rgba(255,255,255,0.58)', backgroundColor: 'rgba(16,42,92,0.35)', direction }}>
            <GlobeIcon />
            <Text style={[typography.labelSm, { color: '#fff' }]}>{localeLabel}{isRTL ? ' (RTL)' : ''}</Text>
          </LinearGradient>
        </PressableScale>
        <LinearGradient colors={['rgba(227,179,65,0.55)', 'rgba(160,110,25,0.45)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(227,179,65,0.65)', borderTopColor: 'rgba(255,255,255,0.65)' }}>
          <Text style={[typography.labelSm, { color: '#fff', writingDirection: 'ltr' }]}>iOS 27</Text>
        </LinearGradient>
      </View>

      {showLanguages && (
        <Card style={{ padding: spacing.lg, borderRadius: radius.lg }}>
          <LanguagePicker />
        </Card>
      )}

      {/* Editorial glass hero */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, paddingVertical: spacing.lg }}>
        <LogoTile size={128} />
        <View style={{ gap: spacing.sm, maxWidth: 330, alignItems: 'center' }}>
          <Text style={[typography.display, { color: '#fff', textAlign: 'center' }]}>{t('authHeadline')}</Text>
          <Text style={[typography.body, { color: 'rgba(208,216,238,0.88)', textAlign: 'center', maxWidth: 305 }]}>{t('authSubtitle')}</Text>
        </View>

        {/* Liquid Glass auth pane: buttons only, until a sign-in path is chosen */}
        <Card style={{ width: '100%', padding: spacing.xl, gap: spacing.md, borderRadius: radius.xl }}>
          {view === 'options' ? (
            <>
              {/* No OAuth backend yet: reveals the email login/register form. */}
              <Button title={t('authAppleGoogle')} icon={<PasskeyIcon />} onPress={openForm} />
              <Button title={t('authEmail')} icon={<MailIcon />} ghost onPress={openForm} />
              {(!!onContinueLocal || !!onCancel) && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs, direction }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.20)' }} />
                  <Text style={[typography.bodyMd, { color: 'rgba(208,216,238,0.88)' }]}>{t('authDivider')}</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.20)' }} />
                </View>
              )}
              {!!onContinueLocal && <Button title={t('authContinueLocal')} icon={<BoltIcon />} ghost onPress={() => onContinueLocal(name.trim())} />}
              {!!onCancel && <Button title={t('cancel')} ghost onPress={onCancel} />}
            </>
          ) : (
            <>
              <ChipRow>
                <Chip title={t('login')} selected={mode === 'login'} onPress={() => setMode('login')} />
                <Chip title={t('register')} selected={mode === 'register'} onPress={() => setMode('register')} />
              </ChipRow>
              {mode === 'register' && <Field placeholder={t('name')} value={name} onChangeText={setName} />}
              <Field placeholder={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
                style={{ writingDirection: 'ltr', textAlign: email ? 'left' : (isRTL ? 'right' : 'left') }} />
              <Field placeholder={t('password')} value={password} onChangeText={setPassword} secureTextEntry />
              <ErrorText message={error} />
              <Button title={mode === 'login' ? t('login') : t('createAccount')} onPress={submit} loading={loading} />
              <Button title={t('authBack')} ghost onPress={() => { setError(null); setView('options'); }} />
              {!!onCancel && <Button title={t('cancel')} ghost onPress={onCancel} />}
            </>
          )}
        </Card>
      </View>

      <Text style={[typography.labelSm, { color: 'rgba(208,216,238,0.82)', textAlign: 'center' }]}>{t('authFooter')}</Text>
    </ScrollView>
  );
}
