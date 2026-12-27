import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./api/client";

const NONE: Record<string, string> = {};

/** The photos for a page of cards, by person. Asked for once: the version in the key changes only when a photo does. */
export function usePhotos(people: { id: string; photoVersion?: string }[] = []): Record<string, string> {
  const wanted = people.filter((p) => p.photoVersion).map((p) => ({ id: p.id, key: `${p.id} ${p.photoVersion}` })).sort((a, b) => a.key.localeCompare(b.key));
  const photos = useQuery({
    queryKey: ["photos", ...wanted.map((w) => w.key)], enabled: wanted.length > 0, staleTime: Infinity, placeholderData: keepPreviousData,
    queryFn: async () => Object.fromEntries((await unwrap(api.GET("/api/v1/members/photos", { params: { query: { ids: wanted.map((w) => w.id) } } }))).map((p) => [p.id, p.photoUrl])),
  });
  return photos.data ?? NONE;
}
