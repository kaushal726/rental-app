/* App PIN, chosen on each device the first time the app opens. Keeps someone who picks up
 * the phone out of tenant details. Only a salted SHA-256 is stored (localStorage); being
 * unlocked lasts until the browser session ends (sessionStorage).
 * The real protection for the data is the Sheet's access key; forgetting the PIN means
 * disconnecting and entering that key again (see Settings → "Forgot PIN").
 */
import { useSyncExternalStore } from "react";

export const PIN_LENGTH = 4;
const PIN_KEY = "rental_app_pin_v1";
const SESSION_KEY = "rental_app_unlocked_v1";

interface StoredPin {
  salt: string;
  hash: string;
}

let unlockedInMemory = false; // fallback when sessionStorage is blocked
let pinInMemory: StoredPin | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readPin(): StoredPin | null {
  try {
    const raw = localStorage.getItem(PIN_KEY);
    return raw ? (JSON.parse(raw) as StoredPin) : pinInMemory;
  } catch {
    return pinInMemory;
  }
}

export function hasPin(): boolean {
  return readPin() !== null;
}

export function isValidPin(pin: string): boolean {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin);
}

function setUnlocked(value: boolean): void {
  unlockedInMemory = value;
  try {
    if (value) sessionStorage.setItem(SESSION_KEY, "1");
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage blocked: the in-memory flag covers this page load.
  }
  notify();
}

export function isUnlocked(): boolean {
  if (unlockedInMemory) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export async function choosePin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error(`PIN must be ${PIN_LENGTH} digits`);
  const salt = crypto.randomUUID();
  const stored = { salt, hash: await sha256Hex(salt + pin) };
  pinInMemory = stored;
  try {
    localStorage.setItem(PIN_KEY, JSON.stringify(stored));
  } catch {
    // Storage blocked: the PIN only lasts for this page load.
  }
  setUnlocked(true);
}

/** Resolves true and unlocks for this session when the PIN is right. */
export async function unlockWithPin(pin: string): Promise<boolean> {
  const stored = readPin();
  if (!stored || (await sha256Hex(stored.salt + pin)) !== stored.hash) return false;
  setUnlocked(true);
  return true;
}

export function lock(): void {
  setUnlocked(false);
}

export function forgetPin(): void {
  pinInMemory = null;
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    // nothing stored
  }
  setUnlocked(false);
}

export function usePinState(): "choose" | "locked" | "unlocked" {
  return useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, () => (!hasPin() ? "choose" : isUnlocked() ? "unlocked" : "locked"));
}
