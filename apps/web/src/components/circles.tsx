"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { call } from "@/lib/api/client";
import type { Circle, Circles as Found, Seat } from "@/lib/api/network";
import { useRefresh } from "@/lib/network";
import { useMe } from "@/lib/session";
import { Ring } from "./ring";
import { Empty, Loading, Problem, useAction } from "./ui";

export const useCircles = () => useQuery({ queryKey: ["circles"], refetchInterval: 20_000, queryFn: () => call<Found>("GET", "/circles") });

/** The same ring in words, starting with what the reader gives. */
function Gifts({ seats, me }: { seats: Seat[]; me: string }) {
  const t = useTranslations("circles");
  return (
    <ol className="grid gap-2.5">
      {seats.map((s, i) => {
        const to = seats[(i + 1) % 3]!;
        const link = (p: Seat) => <Link href={`/app/people/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>;
        return (
          <li key={s.id} className="wrap-anywhere">
            <span className={`tag me-2 ${s.id === me ? "tag-can" : to.id === me ? "tag-need" : ""}`}>{s.skill}</span>
            {s.id === me ? t.rich("you-give", { to: () => link(to) }) : to.id === me ? t.rich("gives-you", { from: () => link(s) }) : t.rich("gives", { from: () => link(s), to: () => link(to) })}
          </li>
        );
      })}
    </ol>
  );
}

function CircleCard({ circle: c, me }: { circle: Circle; me: string }) {
  const t = useTranslations("circles");
  const router = useRouter();
  const refresh = useRefresh();
  const { busy, error, run } = useAction();
  const yes = c.seats.filter((s) => s.joined).length, mine = c.seats.find((s) => s.id === me)!.joined;
  const again = () => refresh("circles", "workspaces", "notices");
  const start = () => run(async () => { try { await call("POST", "/circles", { secondId: c.seats[1]!.id, thirdId: c.seats[2]!.id }); } finally { await again(); } });
  const join = () => run(async () => { try { const r = await call<{ workspaceId?: string }>("POST", `/circles/${c.id}/join`); if (r.workspaceId) router.push(`/app/messages/${r.workspaceId}`); } finally { await again(); } });
  const leave = () => run(async () => { await call("POST", `/circles/${c.id}/leave`); await again(); });
  const waiting = c.seats.filter((s) => !s.joined && s.id !== me).map((s) => s.name);
  return (
    <article className={`panel grid items-center gap-x-6 gap-y-4 sm:grid-cols-[13rem_1fr] ${c.status === "OPEN" && !mine ? "border-primary!" : ""}`}>
      <Ring seats={c.seats} closed={c.status === "CLOSED"} className="mx-auto w-full max-w-[13rem]" />
      <div className="min-w-0">
        <h3 className="heading">{c.status === "CLOSED" ? t("closed") : c.status === "SUGGESTED" ? t("could") : mine ? t("waiting-title", { yes }) : t("asked", { yes })}</h3>
        <div className="mt-3"><Gifts seats={c.seats} me={me} /></div>
        {c.status === "OPEN" && mine && <p className="mt-3 text-muted">{t("waiting-for", { names: waiting.join(", ") })}</p>}
        <div className="mt-4 flex flex-wrap gap-2.5">
          {c.status === "SUGGESTED" && <button type="button" className="btn btn-primary" disabled={busy} onClick={start}>{t("start")}</button>}
          {c.status === "OPEN" && !mine && <><button type="button" className="btn btn-primary" disabled={busy} onClick={join}>{yes === 2 ? t("complete") : t("join")}</button><button type="button" className="btn" disabled={busy} onClick={leave}>{t("no")}</button></>}
          {c.status === "OPEN" && mine && <button type="button" className="btn" disabled={busy} onClick={leave}>{t("withdraw")}</button>}
          {c.status === "CLOSED" && c.workspaceId && <Link href={`/app/messages/${c.workspaceId}`} className="btn btn-primary">{t("open-workspace")}</Link>}
        </div>
        <div className="mt-3 empty:hidden"><Problem error={error} /></div>
      </div>
    </article>
  );
}

export function CirclesPage() {
  const t = useTranslations("circles");
  const me = useMe();
  const found = useCircles();
  if (found.error) return <Problem error={found.error} retry={() => void found.refetch()} />;
  if (!found.data) return <Loading />;
  const { open, suggested } = found.data, id = me.profile!.id, skills = me.profile!.skills;
  const said = !!skills?.offers.length && !!skills.needs.length;
  return (
    <div className="grid gap-8">
      {open.length > 0 && <section className="grid gap-4"><h2 className="heading">{t("yours")}</h2>{open.map((c) => <CircleCard key={c.id} circle={c} me={id} />)}</section>}
      {suggested.length > 0 && <section className="grid gap-4"><h2 className="heading">{t("possible")}</h2>{suggested.map((c) => <CircleCard key={c.seats.map((s) => s.id).join()} circle={c} me={id} />)}</section>}
      {!suggested.length && <Empty title={said ? t("none") : t("tell-us")}>{said ? t("none-text") : <Link href="/app/profile" className="link">{t("add-skills")}</Link>}</Empty>}
    </div>
  );
}

/** On the home page: one circle that needs an answer, or else one that could be. Nothing at all when there is neither. */
export function CircleNudge() {
  const t = useTranslations("circles");
  const { data } = useCircles();
  const me = useMe().profile!.id;
  const c = data?.open.find((x) => x.status === "OPEN" && !x.seats.find((s) => s.id === me)?.joined) ?? data?.suggested[0];
  if (!c) return null;
  const others = c.seats.filter((s) => s.id !== me).map((s) => s.name);
  return (
    <Link href="/app/circles" className="panel pressable flex items-center gap-4">
      <Ring seats={c.seats} className="w-24 shrink-0" />
      <span className="min-w-0"><span className="heading block font-semibold">{c.status === "OPEN" ? t("nudge-asked") : t("nudge-could")}</span><span className="mt-1 block text-muted wrap-anywhere">{t("nudge-with", { a: others[0]!, b: others[1]! })}</span></span>
    </Link>
  );
}
