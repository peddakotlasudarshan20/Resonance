import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./api/client";
import { nextStep, useSession } from "./session";

export const STAGES = ["IDEA", "HYPOTHESIS", "THEORY", "MATHEMATICS", "COMPUTATION", "SIMULATION", "EXPERIMENT_PLANNED", "EXPERIMENT_RUNNING", "EXPERIMENT_RESULTS", "REPLICATED", "PUBLISHED"] as const;
export type Stage = (typeof STAGES)[number];
export const KINDS = ["NOTE", "THEORY", "SIMULATION", "EXPERIMENT", "REVIEW"] as const;
/** From this stage on, the API asks for a link to the evidence. */
export const PROVEN = STAGES.indexOf("EXPERIMENT_RESULTS");

const useOpen = () => { const { user, me } = useSession(); return !!user && !!me && !nextStep(me); };
export const useRequests = () => useQuery({ queryKey: ["requests"], enabled: useOpen(), refetchInterval: 10_000, queryFn: () => unwrap(api.GET("/api/v1/requests")) });
export const useWorkspaces = () => useQuery({ queryKey: ["workspaces"], enabled: useOpen(), refetchInterval: 10_000, queryFn: () => unwrap(api.GET("/api/v1/workspaces")) });

/** What is waiting for this person: requests to answer and messages to read. */
export function useWaiting(): number {
  const requests = useRequests().data ?? [], spaces = useWorkspaces().data ?? [];
  return requests.filter((r) => r.incoming && r.status === "PENDING").length + spaces.reduce((n, w) => n + (w.unread ?? 0), 0);
}
