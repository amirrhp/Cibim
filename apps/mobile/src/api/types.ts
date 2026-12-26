export type TransactionKind = 'income' | 'expense';
export type Scope = 'personal' | 'family';

export interface User { id: string; email: string; name: string; family_id?: string | null; /** True for the no-account local profile (offline-only, no server session). */ local?: boolean; }
export interface Family { id: string; name: string; invite_code?: string; created_at?: string; }
export interface FamilyMember { id: string; name: string; email?: string; }
export interface Category { id: string; name: string; kind?: TransactionKind | null; updated_at?: string; }
export interface Transaction {
  id: string; // client-generated UUID, also used as the server id for sync upserts
  amount: number; kind: TransactionKind; category_id: string | null;
  note: string; occurred_at: string; // ISO
  scope: Scope; user_id?: string | null;
  updated_at: string; // ISO, bumped on every local change
  deleted: boolean; dirty: boolean; // dirty = not yet pushed to the server
}
export interface TokenPair { access_token: string; refresh_token: string; token_type: string; }
