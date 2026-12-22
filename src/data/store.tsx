/* Holds the data from the Sheet.
 *
 * Fast start: the last data the Sheet sent is kept on this phone (IndexedDB). The app reads
 * it first and shows it at once, then loads from the Sheet and replaces it. Loading from the
 * Sheet is also what upgrades the Sheet itself when a new app version needs new columns.
 * Instant changes: an action can carry `apply`, a guess of its result. The screen shows
 * the guess straight away while the Sheet saves; when the Sheet answers, its data replaces
 * the guess (with any still-pending guesses re-applied on top). If the Sheet refuses, the
 * guess is dropped and the error is thrown to the caller.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { callApi, errorCode, type Action, type ApiReply } from "../api/client";
import type { Connection } from "../api/connection";
import { useViewOnly } from "../app/viewOnly";
import { clearCachedData, readCachedData, withDefaults, writeCachedData } from "./cache";
import type { RentalData } from "./types";

type LoadState =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; data: RentalData };

type Change = (data: RentalData) => RentalData;
type WriteAction = Exclude<Action, { action: "load" }>;

interface Store {
  state: LoadState;
  /** A background refresh or save is in flight. */
  syncing: boolean;
  reload: () => void;
  /** Sends a change; resolves with the Sheet's reply once saved, throws ApiError otherwise. */
  run: (action: WriteAction, apply?: Change) => Promise<ApiReply>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ connection, children }: { connection: Connection; children: ReactNode }) {
  const [server, setServer] = useState<RentalData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ id: number; apply: Change }[]>([]);
  const [inFlight, setInFlight] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const nextId = useRef(1);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const accept = useCallback((reply: ApiReply) => {
    // A Sheet script that is a version behind may not send fields a newer screen reads.
    const data = withDefaults(reply.data);
    setServer(data);
    setLoadError(null);
    void writeCachedData(connection.url, data);
  }, [connection.url]);

  useEffect(() => {
    let cancelled = false;
    setInFlight((n) => n + 1);
    // 1. What this phone already has, so the app is usable straight away. 2. The Sheet's answer.
    readCachedData(connection.url)
      .then((saved) => {
        if (saved && !cancelled) setServer((current) => current ?? saved);
        return callApi(connection, { action: "load" });
      })
      .then((reply) => !cancelled && accept(reply))
      .catch((err: unknown) => {
        if (cancelled) return;
        const code = errorCode(err);
        // A wrong key means this device lost access: never keep showing its old copy.
        if (code === "wrong_key") {
          void clearCachedData();
          setServer(null);
        }
        setLoadError(code);
      })
      .finally(() => setInFlight((n) => n - 1));
    return () => {
      cancelled = true;
    };
  }, [connection, attempt, accept]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const run = useCallback<Store["run"]>((action, apply) => {
    const id = nextId.current++;
    if (apply) setPending((list) => [...list, { id, apply }]);
    setInFlight((n) => n + 1);
    // One request at a time, in order: the Sheet applies changes in the order they were made.
    const result = queue.current.then(() => callApi(connection, action)).then(
      (reply) => {
        accept(reply);
        return reply;
      },
    ).finally(() => {
      setPending((list) => list.filter((p) => p.id !== id));
      setInFlight((n) => n - 1);
    });
    queue.current = result.catch(() => undefined);
    return result;
  }, [connection, accept]);

  const state = useMemo<LoadState>(() => {
    if (server) return { status: "ready", data: pending.reduce((data, p) => p.apply(data), server) };
    if (loadError) return { status: "error", code: loadError };
    return { status: "loading" };
  }, [server, pending, loadError]);

  const value = useMemo(() => ({ state, syncing: inFlight > 0, reload, run }), [state, inFlight, reload, run]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore outside StoreProvider");
  return store;
}

/** False while this phone's "View only" switch (Settings) is on. */
export function useCanEdit(): boolean {
  return !useViewOnly();
}
