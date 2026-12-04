// The storage seam. The app only ever talks to `Store`.
// Methods return Promises even though localStorage is synchronous, so that a
// future Neon-backed store (network calls) is a drop-in replacement.

/** Bump when the shape of saved data changes; old saves can then be migrated. */
export const SCHEMA_VERSION = 1;

export const APP_ID = "job-search-harness";

/** A complete backup of everything the app has saved. */
export interface Backup {
  app: typeof APP_ID;
  schemaVersion: number;
  exportedAt: string; // ISO 8601
  data: Record<string, unknown>;
}

export interface Store {
  /** Returns the saved value, or null if nothing is saved under `key`. */
  load<T>(key: string): Promise<T | null>;
  save<T>(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
  /** Everything this app saved, as one JSON-serialisable backup. */
  exportAll(): Promise<Backup>;
  /** Replaces all saved data with the backup's. Validates first; on error nothing changes. */
  importAll(backup: unknown): Promise<void>;
}

/** Saved data exists but cannot be read. Thrown instead of returning null so the
 *  app never mistakes damaged data for "nothing saved" and overwrites it. */
export class StoreCorruptError extends Error {
  constructor(public readonly key: string, cause?: unknown) {
    super(`Saved data for "${key}" could not be read`, { cause });
    this.name = "StoreCorruptError";
  }
}

export class BackupRejectedError extends Error {
  constructor(reason: string) {
    super(`Backup rejected: ${reason}`);
    this.name = "BackupRejectedError";
  }
}

/** Checks an unknown value (e.g. a parsed file the user picked) is a backup we can import. */
export function validateBackup(value: unknown): Backup {
  if (typeof value !== "object" || value === null) {
    throw new BackupRejectedError("not a JSON object");
  }
  const b = value as Partial<Backup>;
  if (b.app !== APP_ID) {
    throw new BackupRejectedError(`made by "${String(b.app)}", not ${APP_ID}`);
  }
  if (typeof b.schemaVersion !== "number") {
    throw new BackupRejectedError("missing schemaVersion");
  }
  if (b.schemaVersion > SCHEMA_VERSION) {
    throw new BackupRejectedError(
      `made by a newer version of the app (schema ${b.schemaVersion}, this app reads up to ${SCHEMA_VERSION})`,
    );
  }
  if (typeof b.data !== "object" || b.data === null || Array.isArray(b.data)) {
    throw new BackupRejectedError("missing data");
  }
  return b as Backup;
}
