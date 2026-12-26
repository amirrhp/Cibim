import type { Category, Transaction } from '../api/types';

/**
 * Offline-first local store. UI always reads/writes here first;
 * the sync layer (src/store/sync.ts) pushes dirty rows and pulls server changes.
 */
export interface Repository {
  init(): Promise<void>;
  listTransactions(): Promise<Transaction[]>; // non-deleted, newest first
  listDirtyTransactions(): Promise<Transaction[]>; // including soft-deleted, awaiting push
  upsertTransaction(tx: Transaction): Promise<void>;
  listCategories(): Promise<Category[]>;
  upsertCategory(cat: Category): Promise<void>;
  getMeta(key: string): Promise<string | null>;
  setMeta(key: string, value: string): Promise<void>;
}

/** In-memory fallback (web if SQLite fails, tests). TODO: persist via IndexedDB on web if needed. */
export class MemoryRepository implements Repository {
  private txs = new Map<string, Transaction>();
  private cats = new Map<string, Category>();
  private meta = new Map<string, string>();
  async init() {}
  async listTransactions() { return [...this.txs.values()].filter((t) => !t.deleted).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at)); }
  async listDirtyTransactions() { return [...this.txs.values()].filter((t) => t.dirty); }
  async upsertTransaction(tx: Transaction) { this.txs.set(tx.id, tx); }
  async listCategories() { return [...this.cats.values()]; }
  async upsertCategory(cat: Category) { this.cats.set(cat.id, cat); }
  async getMeta(key: string) { return this.meta.get(key) ?? null; }
  async setMeta(key: string, value: string) { this.meta.set(key, value); }
}
