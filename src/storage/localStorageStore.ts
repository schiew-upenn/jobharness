import {
  APP_ID,
  type Backup,
  SCHEMA_VERSION,
  type Store,
  StoreCorruptError,
  validateBackup,
} from "./store";

// All keys this app writes start with this prefix, so other apps' data on the
// same origin (every github.io project of the account shares one localStorage)
// is never exported, imported over, or deleted.
const PREFIX = `${APP_ID}:`;

export class LocalStorageStore implements Store {
  constructor(private readonly storage: Storage = globalThis.localStorage) {}

  async load<T>(key: string): Promise<T | null> {
    const raw = this.storage.getItem(PREFIX + key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch (err) {
      throw new StoreCorruptError(key, err);
    }
  }

  async save<T>(key: string, value: T): Promise<void> {
    // setItem throws (QuotaExceededError) when the ~5 MB limit is hit; let it
    // propagate so the UI can say the data was NOT saved.
    this.storage.setItem(PREFIX + key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    this.storage.removeItem(PREFIX + key);
  }

  async exportAll(): Promise<Backup> {
    const data: Record<string, unknown> = {};
    for (const fullKey of this.ownKeys()) {
      const key = fullKey.slice(PREFIX.length);
      data[key] = await this.load(key);
    }
    return { app: APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data };
  }

  async importAll(backup: unknown): Promise<void> {
    const valid = validateBackup(backup); // throws before anything is touched
    const entries = Object.entries(valid.data).map(
      ([key, value]) => [PREFIX + key, JSON.stringify(value)] as const,
    );
    const previous = this.ownKeys().map((k) => [k, this.storage.getItem(k)] as const);
    try {
      for (const [k] of previous) this.storage.removeItem(k);
      for (const [k, v] of entries) this.storage.setItem(k, v);
    } catch (err) {
      // e.g. quota exceeded halfway: put the old data back rather than leave a mix.
      for (const [k] of entries) this.storage.removeItem(k);
      for (const [k, v] of previous) if (v !== null) this.storage.setItem(k, v);
      throw err;
    }
  }

  private ownKeys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < this.storage.length; i++) {
      const k = this.storage.key(i);
      if (k !== null && k.startsWith(PREFIX)) keys.push(k);
    }
    return keys;
  }
}
