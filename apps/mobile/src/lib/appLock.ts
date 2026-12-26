import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * App lock: a PIN privacy screen with optional biometric convenience unlock.
 * The PIN is stored only as a salted SHA-256 hash in SecureStore (AsyncStorage
 * on web, where SecureStore is unavailable). This does NOT encrypt app data.
 */
const PIN_KEY = 'cibim.lock.pinHash';
const BIO_KEY = 'cibim.lock.biometric';
export const LOCK_TIMEOUT_MS = 60_000; // re-lock after 1 minute in background

const store = {
  async get(key: string): Promise<string | null> {
    try { return Platform.OS === 'web' ? await AsyncStorage.getItem(key) : await SecureStore.getItemAsync(key); }
    catch { return null; }
  },
  async set(key: string, value: string): Promise<void> {
    try { if (Platform.OS === 'web') await AsyncStorage.setItem(key, value); else await SecureStore.setItemAsync(key, value); } catch { /* non-fatal */ }
  },
  async remove(key: string): Promise<void> {
    try { if (Platform.OS === 'web') await AsyncStorage.removeItem(key); else await SecureStore.deleteItemAsync(key); } catch { /* non-fatal */ }
  },
};

async function hashPin(salt: string, pin: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

export const isValidPin = (pin: string) => /^\d{4,8}$/.test(pin);
export async function hasPin(): Promise<boolean> { return !!(await store.get(PIN_KEY)); }

export async function setPin(pin: string): Promise<void> {
  const salt = Crypto.randomUUID();
  await store.set(PIN_KEY, `${salt}:${await hashPin(salt, pin)}`);
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = await store.get(PIN_KEY);
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  return !!salt && !!hash && (await hashPin(salt, pin)) === hash;
}

export async function removePin(): Promise<void> {
  await store.remove(PIN_KEY);
  await store.remove(BIO_KEY);
}

export async function biometricEnabled(): Promise<boolean> {
  return (await store.get(BIO_KEY)) === '1';
}
export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  if (enabled) await store.set(BIO_KEY, '1'); else await store.remove(BIO_KEY);
}

/** True when the device has biometric hardware with something enrolled. */
export async function biometricAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch { return false; }
}

/** Fingerprint/Face ID prompt; PIN remains the fallback. Never throws. */
export async function authenticateBiometric(promptMessage: string, cancelLabel: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage, cancelLabel, disableDeviceFallback: true,
    });
    return result.success;
  } catch { return false; }
}
