/* Holds the data loaded from the Sheet. Every change goes to the Sheet first and the screen
 * shows what the Sheet sends back, so nothing is ever shown as saved when it isn't.
 * Kept in memory only: tenant details (Aadhaar, phones) are not cached on the device.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { callApi, errorCode, type Action } from "../api/client";
import type { Connection } from "../api/connection";
import type { RentalData } from "./types";

type LoadState =
  | { status: "loading" }
  | { status: "error"; code: string }
  | { status: "ready"; data: RentalData };

interface Store {
  state: LoadState;
  reload: () => void;
  /** Sends a change; resolves when the Sheet has saved it, throws ApiError otherwise. */
  run: (action: Exclude<Action, { action: "load" }>) => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ connection, children }: { connection: Connection; children: ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => (s.status === "ready" ? s : { status: "loading" }));
    callApi(connection, { action: "load" }).then(
      (data) => !cancelled && setState({ status: "ready", data }),
      (err: unknown) => !cancelled && setState({ status: "error", code: errorCode(err) }),
    );
    return () => {
      cancelled = true;
    };
  }, [connection, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const run = useCallback<Store["run"]>(async (action) => {
    const data = await callApi(connection, action);
    setState({ status: "ready", data });
  }, [connection]);

  const value = useMemo(() => ({ state, reload, run }), [state, reload, run]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore outside StoreProvider");
  return store;
}
