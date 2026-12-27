import { useQuery } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./api/client";
import { nextStep, useSession } from "./session";

type Connection = Schemas["Connection"];

const useOpen = () => { const { user, me } = useSession(); return !!user && !!me && !nextStep(me); };
export const useRequests = () => useQuery({ queryKey: ["requests"], enabled: useOpen(), refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/requests")) });
export const useWorkspaces = () => useQuery({ queryKey: ["workspaces"], enabled: useOpen(), refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/workspaces")) });
/** Kept under "requests", so sending or answering one refreshes both. */
export const useConnections = () => useQuery({ queryKey: ["requests", "connections"], enabled: useOpen(), refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/connections")) });

const WEIGHT = { CONNECTED: 0, RECEIVED: 1, SENT: 2 } as const;
/** How things stand with one person, or about one project. Already working together outweighs anything still open. */
export function standing(all: Connection[], personId: string, projectId?: string): Connection | undefined {
  return all.filter((c) => c.personId === personId && (!projectId || c.projectId === projectId)).sort((a, b) => WEIGHT[a.state] - WEIGHT[b.state])[0];
}

/** Adds what is new to what an open chat already shows. Both lists can hold the same message. */
export function mergeMessages<M extends { id: string; createdAt: string }>(had: M[], got: M[]): M[] {
  const all = new Map([...had, ...got].map((m) => [m.id, m]));
  return [...all.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** What is waiting for this person: requests to answer and messages to read. */
export function useWaiting(): number {
  const requests = useRequests().data ?? [], spaces = useWorkspaces().data ?? [];
  return requests.filter((r) => r.incoming && r.status === "PENDING").length + spaces.reduce((n, w) => n + (w.unread ?? 0), 0);
}
