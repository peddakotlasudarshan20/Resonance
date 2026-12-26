"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { AskReason, Empty, Loading, Pager, Problem } from "../ui";
import { useStaff } from "./session";

type Item = { id: string };
type Props<T extends Item> = {
  name: "reports" | "appeals" | "verification"; load: (page: number) => Promise<{ items?: T[]; hasMore?: boolean }>;
  render: (item: T) => ReactNode; decide: (id: string, approve: boolean, note: string) => Promise<unknown>;
};

/** Every queue works the same way: read it, say yes or no, and write down why. */
export function Queue<T extends Item>({ name, load, render, decide }: Props<T>) {
  const t = useTranslations("staff");
  const { act } = useStaff();
  const queries = useQueryClient();
  const [page, setPage] = useState(0);
  const [asking, setAsking] = useState<{ id: string; approve: boolean } | null>(null);
  const q = useQuery({ queryKey: ["staff", name, page], refetchInterval: 15_000, queryFn: () => load(page) });
  return (
    <>
      <h1 className="title mb-2">{t(name)}</h1>
      <p className="mb-6 prose-width text-muted">{t(`${name}-text`)}</p>
      {q.error ? <Problem error={q.error} retry={() => void q.refetch()} /> : !q.data ? <Loading /> : q.data.items!.length === 0 ? <Empty title={t("queue-empty")} /> : (
        <><ul className="grid gap-4">{q.data.items!.map((i) => (
          <li key={i.id} className="panel">{render(i)}
            <div className="mt-4 flex flex-wrap gap-3"><button type="button" className="btn btn-primary" onClick={() => setAsking({ id: i.id, approve: true })}>{t(`${name}-yes`)}</button><button type="button" className="btn" onClick={() => setAsking({ id: i.id, approve: false })}>{t(`${name}-no`)}</button></div></li>
        ))}</ul><Pager page={page} hasMore={!!q.data.hasMore} onPage={setPage} /></>
      )}
      <AskReason open={asking !== null} onClose={() => setAsking(null)} title={t(asking?.approve ? `${name}-yes` : `${name}-no`)} label={t(`${name}-note`)} action={t("decide")}
        onSubmit={async (note) => { await act(() => decide(asking!.id, asking!.approve, note)); await queries.invalidateQueries({ queryKey: ["staff"] }); }} />
    </>
  );
}
