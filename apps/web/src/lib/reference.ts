"use client";

import { useQuery } from "@tanstack/react-query";
import { api, unwrap, type Schemas } from "./api/client";

type Reference = Schemas["Reference"];

/** Skills under their headings, in the order of the headings. What members added themselves comes last. */
export const groupedSkills = (r: Reference, other: string) => r.skills.map((s) => ({ id: s.id, name: s.name, group: s.groupName ?? other }))
  .sort((a, b) => Number(a.group === other) - Number(b.group === other) || a.group.localeCompare(b.group));
/** The topics of the chosen fields, under the name of each field. */
export const topicsOf = (r: Reference, fieldIds: string[]) => fieldIds.flatMap((id) => r.subtopics.filter((s) => s.fieldId === id).map((s) => ({ id: s.id, name: s.name, group: r.fields.find((f) => f.id === id)?.name })));

export const useReference = () => useQuery({ queryKey: ["reference"], staleTime: 10 * 60_000, queryFn: () => unwrap(api.GET("/api/v1/reference")) });
