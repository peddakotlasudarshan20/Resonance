import { useQuery, useQueryClient } from "@tanstack/react-query";
import { call } from "./api/client";
import type { Community, FeedItem, Found, Notices, Opportunity, OrgNetwork, Page, Paper, PostCard, PostView, Tools } from "./api/network";
import { nextStep, useSession } from "./session";

const query = (o: Record<string, string | number | boolean | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== "" && v !== false) p.set(k, String(v)); const s = p.toString(); return s ? `?${s}` : ""; };
type Filter = Record<string, string | number | boolean | undefined>;

export const useFeed = () => useQuery({ queryKey: ["feed"], refetchInterval: 30_000, queryFn: () => call<FeedItem[]>("GET", "/feed") });
export const useCommunities = () => useQuery({ queryKey: ["communities"], queryFn: () => call<Community[]>("GET", "/communities") });
export const usePosts = (f: Filter) => useQuery({ queryKey: ["posts", f], refetchInterval: 20_000, placeholderData: (d) => d, queryFn: () => call<Page<PostCard>>("GET", `/posts${query(f)}`) });
export const usePost = (id: string) => useQuery({ queryKey: ["post", id], refetchInterval: 10_000, queryFn: () => call<PostView>("GET", `/posts/${id}`) });
export const useOpportunities = (f: Filter) => useQuery({ queryKey: ["opportunities", f], placeholderData: (d) => d, queryFn: () => call<Page<Opportunity>>("GET", `/opportunities${query(f)}`) });
export const usePapers = (f: Filter) => useQuery({ queryKey: ["papers", f], placeholderData: (d) => d, queryFn: () => call<Page<Paper>>("GET", `/papers${query(f)}`) });
export const useSearch = (q: string) => useQuery({ queryKey: ["search", q], enabled: q.trim().length > 1, placeholderData: (d) => d, queryFn: () => call<Found>("GET", `/search${query({ q: q.trim() })}`) });
export const useOrgNetwork = (slug: string) => useQuery({ queryKey: ["org-network", slug], queryFn: () => call<OrgNetwork>("GET", `/organisations/${slug}/network`) });
export const useTools = (space: string, on: boolean) => useQuery({ queryKey: ["tools", space], enabled: on, refetchInterval: 8_000, queryFn: () => call<Tools>("GET", `/workspaces/${space}/tools`) });
export function useNotices() {
  const { user, me } = useSession();
  return useQuery({ queryKey: ["notices"], enabled: !!user && !!me && !nextStep(me), refetchInterval: 20_000, queryFn: () => call<Notices>("GET", "/notices") });
}
/** Reads again whatever a change could have touched. */
export function useRefresh() {
  const queries = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => queries.invalidateQueries({ queryKey: [k] })));
}
