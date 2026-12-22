/* The last data the Sheet sent, kept on this phone (IndexedDB) so the app opens at once with
 * what it knew, then refreshes from the Sheet. Tied to the Sheet's URL; cleared when the
 * device disconnects or loses access.
 *
 * Data saved by an older version of the app may lack fields a newer one added (for example
 * a tenant's extra phone numbers), so everything read back is filled in with empty values
 * first: screens can rely on every field being there.
 */
import { TENANT_FIELDS, type RentalData, type Tenant } from "./types";

const DB_NAME = "rentbook";
const STORE = "cache";
const KEY = "sheet-data";
/** Where the app kept this before IndexedDB; read once, then moved. */
const LEGACY_KEY = "rental_app_cache_v1";

interface Cached {
  url: string;
  data: RentalData;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

const emptyTenantFields = (): Record<string, string> => Object.fromEntries(TENANT_FIELDS.map((f) => [f, ""]));
const withAllFields = (people: Tenant[] | undefined): Tenant[] => (people ?? []).map((p) => ({ ...emptyTenantFields(), ...p }) as Tenant);

/** Data from an older app version, with every field a current screen reads. */
export function withDefaults(data: RentalData): RentalData {
  return { ...data, settings: data.settings ?? [], tenants: withAllFields(data.tenants), historyTenants: withAllFields(data.historyTenants) };
}

const isUsable = (cached: Cached | null | undefined, url: string): cached is Cached => Boolean(cached && cached.url === url && cached.data?.rooms);

function readLegacy(): Cached | null {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
}

function dropLegacy(): void {
  try {
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // nothing stored
  }
}

/** The saved data for this Sheet, or null when there is none (or storage is unavailable). */
export async function readCachedData(url: string): Promise<RentalData | null> {
  try {
    const saved = await run<Cached | undefined>("readonly", (store) => store.get(KEY));
    if (isUsable(saved, url)) return withDefaults(saved.data);
  } catch {
    // IndexedDB blocked (private window): fall through to the old copy, if any.
  }
  const legacy = readLegacy();
  if (!isUsable(legacy, url)) return null;
  void writeCachedData(url, legacy.data).then(dropLegacy);
  return withDefaults(legacy.data);
}

export async function writeCachedData(url: string, data: RentalData): Promise<void> {
  try {
    await run("readwrite", (store) => store.put({ url, data } satisfies Cached, KEY));
  } catch {
    // Storage full or blocked: the app just loads from the Sheet next time.
  }
}

export async function clearCachedData(): Promise<void> {
  dropLegacy();
  try {
    await run("readwrite", (store) => store.delete(KEY));
  } catch {
    // nothing stored
  }
}
