import * as SQLite from 'expo-sqlite';
import type { Category, Transaction } from '../api/types';
import type { Repository } from './repository';

// Rows are stored as JSON blobs keyed by id: simple, schema-tolerant while the API settles.
// TODO: normalize into columns + indexes if transaction volume grows.
export class SqliteRepository implements Repository {
  private db: SQLite.SQLiteDatabase | null = null;
  async init() {
    this.db = await SQLite.openDatabaseAsync('cibim.db');
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS transactions (id TEXT PRIMARY KEY, occurred_at TEXT, dirty INTEGER, deleted INTEGER, data TEXT);
      CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, data TEXT);
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
    `);
  }
  private get database(): SQLite.SQLiteDatabase {
    if (!this.db) throw new Error('Repository not initialized');
    return this.db;
  }
  async listTransactions(): Promise<Transaction[]> {
    const rows = await this.database.getAllAsync<{ data: string }>('SELECT data FROM transactions WHERE deleted = 0 ORDER BY occurred_at DESC');
    return rows.map((r) => JSON.parse(r.data) as Transaction);
  }
  async listDirtyTransactions(): Promise<Transaction[]> {
    const rows = await this.database.getAllAsync<{ data: string }>('SELECT data FROM transactions WHERE dirty = 1');
    return rows.map((r) => JSON.parse(r.data) as Transaction);
  }
  async upsertTransaction(tx: Transaction) {
    await this.database.runAsync(
      'INSERT INTO transactions (id, occurred_at, dirty, deleted, data) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET occurred_at=excluded.occurred_at, dirty=excluded.dirty, deleted=excluded.deleted, data=excluded.data',
      tx.id, tx.occurred_at, tx.dirty ? 1 : 0, tx.deleted ? 1 : 0, JSON.stringify(tx),
    );
  }
  async listCategories(): Promise<Category[]> {
    const rows = await this.database.getAllAsync<{ data: string }>('SELECT data FROM categories');
    return rows.map((r) => JSON.parse(r.data) as Category);
  }
  async upsertCategory(cat: Category) {
    await this.database.runAsync('INSERT INTO categories (id, data) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET data=excluded.data', cat.id, JSON.stringify(cat));
  }
  async getMeta(key: string): Promise<string | null> {
    const row = await this.database.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', key);
    return row?.value ?? null;
  }
  async setMeta(key: string, value: string) {
    await this.database.runAsync('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
  }
}

/** SQLite where available; in-memory fallback if opening fails (e.g. some web setups). */
export async function createRepository(): Promise<Repository> {
  const { MemoryRepository } = await import('./repository');
  try {
    const repo = new SqliteRepository();
    await repo.init();
    return repo;
  } catch {
    const repo = new MemoryRepository();
    await repo.init();
    return repo;
  }
}
