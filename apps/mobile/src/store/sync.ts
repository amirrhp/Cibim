import { api, asArray } from '../api/client';
import type { Category, Transaction } from '../api/types';
import type { Repository } from './repository';

/** Normalize a server transaction into the local shape, tolerating missing fields. */
export function normalizeTransaction(raw: Partial<Transaction> & { id: string; family_id?: string | null; deleted_at?: string | null }): Transaction {
  return {
    id: String(raw.id),
    amount: Number(raw.amount ?? 0),
    kind: raw.kind === 'income' ? 'income' : 'expense',
    category_id: raw.category_id ?? null,
    note: raw.note ?? '',
    occurred_at: raw.occurred_at ?? raw.updated_at ?? new Date().toISOString(),
    scope: raw.scope === 'family' || raw.family_id ? 'family' : 'personal',
    user_id: raw.user_id ?? null,
    updated_at: raw.updated_at ?? new Date().toISOString(),
    deleted: !!raw.deleted || !!raw.deleted_at,
    dirty: false,
  };
}

/**
 * Push dirty local rows, then pull server changes since the last pull.
 * Last-write-wins by updated_at. Throws on network failure; callers treat sync as best-effort.
 */
export async function syncNow(repo: Repository): Promise<void> {
  const dirty = await repo.listDirtyTransactions();
  if (dirty.length) {
    await api.syncPush(dirty.map((tx) => ({
      id: tx.id, kind: tx.kind, amount: tx.amount,
      // Local starter categories don't exist server-side; push uncategorized
      // rather than failing the FK when local-mode data first syncs.
      category_id: tx.category_id?.startsWith('local-') ? null : tx.category_id,
      note: tx.note || null, occurred_at: tx.occurred_at, family: tx.scope === 'family',
      updated_at: tx.updated_at, deleted_at: tx.deleted ? tx.updated_at : null,
    })) as unknown as Transaction[]);
    for (const tx of dirty) await repo.upsertTransaction({ ...tx, dirty: false });
  }
  const since = (await repo.getMeta('lastPullAt')) ?? new Date(0).toISOString();
  const pulledAt = new Date().toISOString();
  const data = await api.syncPull(since);
  const remoteTxs = asArray<Partial<Transaction> & { id: string }>(data, 'transactions');
  const local = new Map((await repo.listTransactions()).map((t) => [t.id, t]));
  for (const raw of remoteTxs) {
    const remote = normalizeTransaction(raw);
    const existing = local.get(remote.id);
    if (!existing || remote.updated_at >= existing.updated_at) await repo.upsertTransaction(remote);
  }
  for (const cat of asArray<Category>(data, 'categories')) await repo.upsertCategory(cat);
  await repo.setMeta('lastPullAt', pulledAt);
}
