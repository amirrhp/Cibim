import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Category, Family, FamilyMember, TokenPair, Transaction, User } from './types';

// Backend base URL; set EXPO_PUBLIC_API_URL in .env (see .env.example).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

// Token storage: SecureStore on native; AsyncStorage on web (SecureStore is unavailable there).
const tokenStore = {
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

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

let accessToken: string | null = null;
let refreshToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

export async function loadTokens(): Promise<boolean> {
  accessToken = await tokenStore.get('cibim.access_token');
  refreshToken = await tokenStore.get('cibim.refresh_token');
  return !!accessToken;
}
async function saveTokens(t: TokenPair) {
  accessToken = t.access_token; refreshToken = t.refresh_token;
  await tokenStore.set('cibim.access_token', t.access_token);
  await tokenStore.set('cibim.refresh_token', t.refresh_token);
}
export async function clearTokens() {
  accessToken = null; refreshToken = null;
  await tokenStore.remove('cibim.access_token'); await tokenStore.remove('cibim.refresh_token');
}

async function raw(path: string, init: RequestInit, auth: boolean): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...((init.headers as Record<string, string>) ?? {}) };
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(`${API_URL}${path}`, { ...init, headers });
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshToken) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await raw('/auth/refresh', { method: 'POST', body: JSON.stringify({ refresh_token: refreshToken }) }, false);
        if (!res.ok) return false;
        await saveTokens((await res.json()) as TokenPair); return true;
      } catch { return false; } finally { refreshing = null; }
    })();
  }
  return refreshing;
}

/** Authenticated JSON request with one automatic refresh-and-retry on 401. */
export async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  let res = await raw(path, init, auth);
  if (res.status === 401 && auth && (await tryRefresh())) res = await raw(path, init, auth);
  if (!res.ok) {
    let detail = `Server error (${res.status})`;
    try { const body = await res.json(); if (body?.detail) detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail); } catch { /* keep default */ }
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const asArray = <T,>(data: unknown, key: string): T[] =>
  Array.isArray(data) ? (data as T[]) : Array.isArray((data as Record<string, unknown>)?.[key]) ? ((data as Record<string, unknown>)[key] as T[]) : [];

export const api = {
  async register(email: string, password: string, name: string): Promise<User> {
    const data = await request<TokenPair & { user?: User }>('/auth/register', { method: 'POST', body: JSON.stringify({ email, password, name }) }, false);
    if (data.access_token) await saveTokens(data);
    return data.user ?? api.me();
  },
  async login(email: string, password: string): Promise<User> {
    const data = await request<TokenPair & { user?: User }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, false);
    await saveTokens(data);
    return data.user ?? api.me();
  },
  me: () => request<User>('/auth/me'),
  createFamily: (name: string) => request<Family>('/families', { method: 'POST', body: JSON.stringify({ name }) }),
  joinFamily: (invite_code: string) => request<Family>('/families/join', { method: 'POST', body: JSON.stringify({ invite_code }) }),
  /** Returns null when the user has no family (backend answers 404). */
  async myFamily(): Promise<Family | null> {
    try { return await request<Family>('/families/me'); }
    catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
  },
  familyMembers: async (): Promise<FamilyMember[]> => asArray(await request('/families/me/members'), 'members'),
  categories: async (): Promise<Category[]> => asArray(await request('/categories'), 'categories'),
  createCategory: (name: string, kind?: string) => request<Category>('/categories', { method: 'POST', body: JSON.stringify({ name, kind }) }),
  transactions: async (): Promise<Transaction[]> => asArray(await request('/transactions'), 'transactions'),
  createTransaction: (tx: Transaction) => request<Transaction>('/transactions', { method: 'POST', body: JSON.stringify(tx) }),
  updateTransaction: (id: string, patch: Partial<Transaction>) => request<Transaction>(`/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  deleteTransaction: (id: string) => request<void>(`/transactions/${id}`, { method: 'DELETE' }),
  syncPush: (transactions: Transaction[], categories: Category[] = []) =>
    request<unknown>('/sync/push', { method: 'POST', body: JSON.stringify({ transactions, categories }) }),
  syncPull: (since: string) => request<unknown>(`/sync/pull?since=${encodeURIComponent(since)}`),
};
export { asArray };
