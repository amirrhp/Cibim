import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { api } from '../api/client';
import type { User } from '../api/types';
import { BodyText, Button, Chip, ChipRow, ErrorText, Field, LanguagePicker, LogoMark, Screen } from '../components/ui';
import { localizeError, useI18n } from '../i18n';
import { spacing } from '../theme/tokens';

export default function AuthScreen({ onAuthed, onContinueLocal, onCancel }: {
  onAuthed: (u: User) => void;
  /** Enter the fully-offline local mode (no account, no server calls). */
  onContinueLocal?: (name: string) => void;
  /** Shown when opened from Settings while already in local mode. */
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setLoading(true); setError(null);
    try {
      const user = mode === 'login' ? await api.login(email.trim(), password) : await api.register(email.trim(), password, name.trim());
      onAuthed(user);
    } catch (e) { setError(localizeError(t, e)); }
    finally { setLoading(false); }
  };
  return (
    <Screen title={t('appName')} subtitle={t('tagline')}>
      <ScrollView contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }} keyboardShouldPersistTaps="handled">
      <LogoMark />
      <ChipRow>
        <Chip title={t('login')} selected={mode === 'login'} onPress={() => setMode('login')} />
        <Chip title={t('register')} selected={mode === 'register'} onPress={() => setMode('register')} />
      </ChipRow>
      {mode === 'register' && <Field placeholder={t('name')} value={name} onChangeText={setName} />}
      <Field placeholder={t('email')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={{ writingDirection: 'ltr', textAlign: 'left' }} />
      <Field placeholder={t('password')} value={password} onChangeText={setPassword} secureTextEntry />
      <ErrorText message={error} />
      <Button title={mode === 'login' ? t('login') : t('createAccount')} onPress={submit} loading={loading} />
      {!!onContinueLocal && (
        <>
          <Button title={t('continueWithoutAccount')} ghost onPress={() => onContinueLocal(name.trim())} />
          <BodyText muted>{t('localModeHint')}</BodyText>
        </>
      )}
      {!!onCancel && <Button title={t('cancel')} ghost onPress={onCancel} />}
      <LanguagePicker />
      </ScrollView>
    </Screen>
  );
}
