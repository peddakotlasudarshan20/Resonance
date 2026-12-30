"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Empty, Loading, Problem, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { useRequests, useWorkspaces } from "@/lib/collab";

function Requests({ list }: { list: Schemas["RequestView"][] }) {
  const t = useTranslations("collab");
  const router = useRouter();
  const queries = useQueryClient();
  const { busy, error, run } = useAction();
  const answer = (id: string, how: "accept" | "decline" | "withdraw") => run(async () => {
    const params = { params: { path: { id } } };
    if (how === "accept") {
      const space = await unwrap(api.POST("/api/v1/requests/{id}/accept", params));
      router.push(`/app/messages/${space.id}`);
    } else await unwrap(how === "decline" ? api.POST("/api/v1/requests/{id}/decline", params) : api.POST("/api/v1/requests/{id}/withdraw", params));
    await Promise.all([queries.invalidateQueries({ queryKey: ["requests"] }), queries.invalidateQueries({ queryKey: ["workspaces"] }), queries.invalidateQueries({ queryKey: ["matches"] })]);
  });
  return (
    <ul className="grid grid-cols-1 gap-3">
      {list.map((r) => (
        <li key={r.id} className="panel wrap-anywhere">
          <p className="font-semibold"><Link href={`/app/people/${r.otherId}`} className="hover:underline">{r.otherName}</Link></p>
          <p className="text-muted">{r.projectTitle ? t("request-project", { title: r.projectTitle }) : t("request-person")}</p>
          <p className="mt-2 whitespace-pre-wrap">{r.message}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {r.incoming ? <>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => answer(r.id, "accept")}>{t("accept")}</button>
              <button type="button" className="btn" disabled={busy} onClick={() => answer(r.id, "decline")}>{t("decline")}</button>
            </> : <><span className="self-center text-muted">{t("waiting")}</span><button type="button" className="btn" disabled={busy} onClick={() => answer(r.id, "withdraw")}>{t("withdraw")}</button></>}
          </div>
        </li>
      ))}
      <Problem error={error} />
    </ul>
  );
}

export default function Messages() {
  const t = useTranslations("collab");
  const format = useFormatter();
  const requests = useRequests();
  const spaces = useWorkspaces();
  const failed = requests.error ?? spaces.error;
  if (failed) return <Problem error={failed} retry={() => { void requests.refetch(); void spaces.refetch(); }} />;
  if (!requests.data || !spaces.data) return <Loading />;
  const open = requests.data.filter((r) => r.status === "PENDING");
  return (
    <>
      <h1 className="title mb-6">{t("messages")}</h1>
      {open.length > 0 && <section className="mb-9"><h2 className="heading mb-3">{t("requests")}</h2><Requests list={open} /></section>}
      <section>
        <h2 className="heading mb-3">{t("workspaces")}</h2>
        {!spaces.data.length ? <Empty title={t("no-workspaces")}><p>{t("no-workspaces-text")}</p><Link href="/app/people" className="btn mt-4">{t("find-people")}</Link></Empty> : (
          <ul className="grid grid-cols-1 gap-3">
            {spaces.data.map((w) => (
              <li key={w.id}><Link href={`/app/messages/${w.id}`} className="panel pressable flex items-center gap-4">
                <span className="min-w-0 grow">
                  <span className="block truncate font-semibold">{w.projectTitle ?? (w.people || t("nobody-left"))}</span>
                  {w.projectTitle && <span className="block truncate text-muted">{w.people}</span>}
                  <span className="block truncate text-muted">{w.lastMessage ?? t("say-hello")}</span>
                </span>
                {w.lastAt && <span className="hidden shrink-0 text-muted sm:block">{format.dateTime(new Date(w.lastAt), { dateStyle: "medium" })}</span>}
                {!!w.unread && <span className="shrink-0 rounded-md bg-primary px-2.5 py-0.5 font-semibold text-on-primary">{t("unread", { count: w.unread })}</span>}
              </Link></li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
