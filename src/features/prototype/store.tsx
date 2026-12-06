import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { initialState, transition, type Action, type Application, type State } from "./model";
import { parseState, readState, saveState, type StoragePort } from "./storage";
declare const __SHARED_DEMO__: boolean;
type SharedSnapshot = { person: string; applications: Application[] };
type ApplicationAction = Extract<Action, { type: "submit" | "stage" | "withdraw" }>;

function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => readState(__SHARED_DEMO__ ? null : browserStorage()));
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(__SHARED_DEMO__ ? "" : loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const latest = useRef(state);
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (__SHARED_DEMO__ || (blocked && !replace)) return;
    try {
      saveState(browserStorage(), next);
      setIssue("");
      if (replace) setBlocked(false);
    } catch (e) {
      setIssue((e as Error).message);
    }
  }
  const revision = useRef(0);
  const saving = useRef(false);

  function applySnapshot(snapshot: SharedSnapshot) {
    const next = {
      ...latest.current,
      activePersonId: snapshot.person,
      applications: snapshot.applications,
    };
    latest.current = next;
    setState(next);
  }

  useEffect(() => {
    if (!__SHARED_DEMO__) return;
    let active = true;
    async function refresh() {
      if (saving.current) return;
      const request = ++revision.current;
      try {
        const response = await fetch("/__shared-demo", { signal: AbortSignal.timeout(5000) });
        if (response.status === 401) {
          if (active && request === revision.current && latest.current.activePersonId) {
            const next = { ...latest.current, activePersonId: null, applications: [] };
            latest.current = next;
            setState(next);
            setIssue("Sesja wygasła. Zaloguj się ponownie.");
          }
          return;
        }
        if (!response.ok) throw new Error();
        const snapshot: SharedSnapshot = await response.json();
        if (active && request === revision.current) {
          applySnapshot(snapshot);
          setIssue("");
        }
      } catch {
        if (active && request === revision.current)
          setIssue("Nie można pobrać zgłoszeń ze wspólnego demo.");
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  function run(action: Action) {
    if (__SHARED_DEMO__ && action.type !== "draft") {
      setError("Ta funkcja jest dostępna w osobnym scenariuszu lokalnym.");
      return false;
    }
    try {
      commit(transition(latest.current, action));
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  async function runApplication(action: ApplicationAction) {
    if (!__SHARED_DEMO__) return run(action);
    if (saving.current) return false;
    saving.current = true;
    revision.current++;
    try {
      const response = await fetch("/__shared-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action),
        signal: AbortSignal.timeout(5000),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      applySnapshot(result);
      setError("");
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "Nie udało się potwierdzić zapisu.");
      return false;
    } finally {
      saving.current = false;
    }
  }

  function importState(raw: string) {
    if (__SHARED_DEMO__) {
      setError("Import jest dostępny w osobnym scenariuszu lokalnym.");
      return false;
    }
    try {
      const next = parseState(raw);
      commit(next, true);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    original: loaded.original,
    run,
    runApplication,
    sharedDemo: __SHARED_DEMO__,
    importState,
    clearError: () => setError(""),
    reset: () => {
      if (__SHARED_DEMO__) {
        setError("Reset jest dostępny w osobnym scenariuszu lokalnym.");
        return;
      }
      commit(initialState(), true);
    },
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
