"use client";

import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError, wake, setIdTokenSource, setStaffToken, unwrap, type Me } from "./api/client";
import { auth } from "./supabase";

type Session = {
  /** undefined while Supabase is still reading the saved session. */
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

setIdTokenSource(async () => (await auth.getSession()).data.session?.access_token ?? null);
if (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && typeof window !== "undefined") void import("./firebase");

function Provider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const queries = useQueryClient();
  useEffect(wake, []);
  useEffect(() => {
    const { data } = auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      setUser((previous) => {
        // Nothing one person loaded may be shown to the next.
        if (previous && previous.id !== next?.id) { queries.clear(); setStaffToken(null); sessionStorage.removeItem("staff"); }
        return previous && previous.id === next?.id ? previous : next;
      });
    });
    return () => data.subscription.unsubscribe();
  }, [queries]);

  const me = useQuery({ queryKey: ["me", user?.id], enabled: !!user, refetchInterval: (q) => (q.state.error ? 6_000 : 30_000), queryFn: () => unwrap(api.GET("/api/v1/me")) });

  const refresh = useCallback(() => queries.invalidateQueries({ queryKey: ["me"] }), [queries]);
  // Only this browser. Every device at once is a separate choice, in Settings.
  const leave = useCallback(async () => { await auth.signOut({ scope: "local" }); }, []);

  const error = me.error as ApiError | null;
  useEffect(() => { if (error?.code === "SESSION_ENDED" || error?.code === "BAD_TOKEN") void leave(); }, [error, leave]);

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
