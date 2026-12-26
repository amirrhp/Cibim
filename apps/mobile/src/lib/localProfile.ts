import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '../api/types';
import { uuid } from './format';

/**
 * Local (no-account) profile. The app is fully usable offline without a
 * server account: transactions/categories live in the local repository and
 * this profile only gives them an owner id + display name. Signing in later
 * (Settings) keeps the local data and syncs it to the account.
 */
const KEY = 'cibim.localProfile';

export interface LocalProfile { id: string; name: string; created_at: string; }

export async function loadLocalProfile(): Promise<LocalProfile | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    if (!parsed.id) return null;
    return { id: parsed.id, name: parsed.name ?? '', created_at: parsed.created_at ?? '' };
  } catch { return null; }
}

export async function saveLocalProfile(profile: LocalProfile): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(profile));
}

/** Create the profile on first use; afterwards return the persisted one. */
export async function ensureLocalProfile(name: string): Promise<LocalProfile> {
  const existing = await loadLocalProfile();
  if (existing) {
    if (name && name !== existing.name) {
      const updated = { ...existing, name };
      await saveLocalProfile(updated);
      return updated;
    }
    return existing;
  }
  const profile: LocalProfile = { id: `local-${uuid()}`, name, created_at: new Date().toISOString() };
  await saveLocalProfile(profile);
  return profile;
}

export async function clearLocalProfile(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

/** Adapt a local profile to the User shape screens already consume. */
export function localProfileToUser(profile: LocalProfile, fallbackName: string): User {
  return { id: profile.id, email: '', name: profile.name || fallbackName, family_id: null, local: true };
}
