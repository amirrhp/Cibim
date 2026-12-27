import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BodyText, Button, ErrorText, Field, Label, LogoMark, useDir } from '../components/ui';
import { useI18n } from '../i18n';
import { authenticateBiometric, biometricAvailable, biometricEnabled, verifyPin } from '../lib/appLock';
import { useTheme } from '../theme/ThemeContext';
import { spacing, typography } from '../theme/tokens';

/** Lock screen shown on start / after background timeout when a PIN is set. */
export default function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n(); const { direction } = useDir();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bioReady, setBioReady] = useState(false);

  const tryBiometric = async () => {
    if (await authenticateBiometric(t('biometricPrompt'), t('cancel'))) onUnlock();
  };

  useEffect(() => {
    (async () => {
      const ready = (await biometricEnabled()) && (await biometricAvailable());
      setBioReady(ready);
      if (ready) tryBiometric(); // convenience first; PIN field stays as fallback
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async () => {
    if (await verifyPin(pin)) { setPin(''); onUnlock(); }
    else { setError(t('pinWrong')); setPin(''); }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background, direction }]}>
      <LogoMark />
      <Text style={[typography.title, { color: colors.text }]}>{t('appName')}</Text>
      <Label>{t('enterPin')}</Label>
      <Field value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 8))}
        keyboardType="number-pad" secureTextEntry autoFocus placeholder="••••"
        onSubmitEditing={submit} style={{ textAlign: 'center', fontSize: 22, letterSpacing: 6 }} />
      <ErrorText message={error} />
      <Button title={t('unlock')} onPress={submit} />
      {bioReady && <Button title={t('useBiometric')} ghost onPress={tryBiometric} />}
      <BodyText muted>{t('lockHint')}</BodyText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
});
