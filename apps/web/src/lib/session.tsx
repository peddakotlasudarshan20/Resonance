"use client";

import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { onIdTokenChanged, signOut, type User } from "firebase/auth";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, setIdTokenSource, setStaffToken, unwrap, type Me } from "./api/client";
import { auth } from "./firebase";

type Session = {
  /** undefined while Firebase is still reading the saved session. */
  user: User | null | undefined;
  me: Me | undefined;
  error: ApiError | null;
  refresh: () => Promise<void>;
  leave: () => Promise<void>;
};

const Context = createContext<Session | null>(null);
export const useSession = () => useContext(Context)!;
/** Inside the signed-in area, where the gate has already waited for the account. */
export const useMe = (): Me => useSession().me!;

setIdTokenSource(async () => (await auth.currentUser?.getIdToken()) ?? null);

function Provider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const queries = useQueryClient();
  useEffect(() => onIdTokenChanged(auth, (next) => {
    setUser((previous) => {
      // Nothing one person loaded may be shown to the next.
      if (previous && previous.uid !== next?.uid) { queries.clear(); setStaffToken(null); sessionStorage.removeItem("staff"); }
      return next;
    });
  }), [queries]);

  const me = useQuery({ queryKey: ["me", user?.uid], enabled: !!user, refetchInterval: 10_000, queryFn: () => unwrap(api.GET("/api/v1/me")) });

  const refresh = useCallback(async () => {
    // A confirmed email reaches the API inside a new token.
    if (auth.currentUser) { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); }
    await queries.invalidateQueries({ queryKey: ["me"] });
  }, [queries]);
  const leave = useCallback(async () => { await signOut(auth); }, []);

  const error = me.error as ApiError | null;
  useEffect(() => { if (error?.code === "SESSION_ENDED" || error?.code === "BAD_TOKEN") void signOut(auth); }, [error]);

  return <Context.Provider value={{ user, me: me.data, error, refresh, leave }}>{children}</Context.Provider>;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: true, refetchOnReconnect: true, retry: (n, e) => n < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) } },
  }));
  return <QueryClientProvider client={client}><Provider>{children}</Provider></QueryClientProvider>;
}

/** Where this person has to go before anything else works, or null when nothing is in the way. */
export function nextStep(me: Me): string | null {
  if (!me.registered) return "/join";
  if (me.status === "SUSPENDED") return "/suspended";
  if (!me.emailVerified) return "/verify-email";
  if (!me.onboarded) return "/onboarding";
  return null;
}
