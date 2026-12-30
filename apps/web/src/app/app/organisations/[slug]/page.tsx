"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { OrganisationNetwork } from "@/components/network/organisation";
import { Loading, Modal, Pager, Problem, SelectField, TextArea, TextField, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { countries } from "@/lib/countries";
import { atLeast, canInvite, canManage, ROLES, type OrgRole } from "@/lib/org-roles";
import { useMe } from "@/lib/session";

type Org = Schemas["OrgView"];

export default function Workspace() {
  const { slug } = useParams<{ slug: string }>();
  const t = useTranslations("orgs");
  const d = useTranslations("dashboard");
  const org = useQuery({ queryKey: ["organisation", slug], queryFn: () => unwrap(api.GET("/api/v1/organisations/{slug}", { params: { path: { slug } } })) });
  if (org.error) return <Problem error={org.error} />;
  if (!org.data) return <Loading />;
  const o = org.data;
  if (!o.myRole) return <Problem error={{ message: t("not-member") }} />;
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="title break-words">{o.name}</h1>
        <p className="mt-1 text-muted">{o.typeName}. {d("you-are", { role: d(`role-${o.myRole}`) })}</p>
        {o.verifiedAt && <p className="mt-2 flex flex-wrap gap-4"><span className="text-good">{d("verified")}</span><Link href={`/organisations/${o.slug}`} className="link">{t("public-page")}</Link></p>}
      </header>
      {atLeast(o.myRole, "MANAGER") && <OrganisationNetwork slug={o.slug} verified={!!o.verifiedAt} industry={o.categoryCode !== "INSTITUTION"} />}
      <Members org={o} />
      {atLeast(o.myRole, "MANAGER") && <Invite org={o} />}
      {!o.verifiedAt && atLeast(o.myRole, "ADMIN") && <Verify org={o} />}
      {atLeast(o.myRole, "MANAGER") && <Details key={o.id} org={o} />}
      <Leave org={o} />
    </div>
  );
}

function useMembersChanged(slug: string) {
  const queries = useQueryClient();
  return () => Promise.all([["org-members", slug], ["org-invitations", slug], ["organisation", slug], ["me"]].map((queryKey) => queries.invalidateQueries({ queryKey })));
}

function Members({ org }: { org: Org }) {
  const t = useTranslations("orgs");
  const d = useTranslations("dashboard");
  const me = useMe();
  const format = useFormatter();
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Schemas["OrgMember"] | null>(null);
  const [role, setRole] = useState<OrgRole>("MEMBER");
  const [title, setTitle] = useState("");
  const changed = useMembersChanged(org.slug);
  const { busy, error, run, setError } = useAction();
  const members = useQuery({ queryKey: ["org-members", org.slug, page], refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/organisations/{slug}/members", { params: { path: { slug: org.slug }, query: { page } } })) });
  const mine = org.myRole!;
  const act = (work: () => Promise<unknown>) => run(async () => { await work(); await changed(); setEditing(null); });
  const at = editing && { params: { path: { slug: org.slug, userId: editing.userId } } };
  return (
    <section className="panel">
      <h2 className="heading mb-3">{t("members")}</h2>
      {members.error ? <Problem error={members.error} /> : !members.data ? <Loading /> : (
        <>
          <ul>{members.data.items!.map((m) => {
            const self = m.userId === me.profile!.id;
            const manage = canManage(mine, m.role) || (self && atLeast(mine, "ADMIN"));
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b py-3 last:border-0">
                <div className="min-w-0 grow basis-56"><Link href={`/app/people/${m.userId}`} className="font-semibold break-words hover:underline">{m.displayName}</Link>{self && <span className="text-muted"> {t("you")}</span>}
                  <p className="text-muted">{[d(`role-${m.role}`), m.title, m.affiliationConfirmedAt && org.verifiedAt && t("confirmed", { date: format.dateTime(new Date(m.affiliationConfirmedAt), { month: "short", year: "numeric" }) })].filter(Boolean).join(". ")}</p></div>
                {manage && <button type="button" className="btn" onClick={() => { setError(null); setEditing(m); setRole(m.role); setTitle(m.title); }}>{t("manage")}<span className="sr-only"> {m.displayName}</span></button>}
              </li>
            );
          })}</ul>
          <Pager page={page} hasMore={!!members.data.hasMore} onPage={setPage} />
        </>
      )}
      {editing && at && (
        <Modal open onClose={() => setEditing(null)} title={editing.displayName}>
          <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void act(() => unwrap(api.PUT("/api/v1/organisations/{slug}/members/{userId}", { ...at, body: { role, title } }))); }}>
            <SelectField label={t("role")} value={role} onChange={(e) => setRole(e.target.value as OrgRole)} options={ROLES.filter((r) => r === editing.role || canManage(mine, r)).map((r) => [r, d(`role-${r}`)] as const)} />
            <p className="hint">{t(`role-${role}`)}</p>
            <TextField label={t("title")} hint={t("title-hint")} maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
            <Problem error={error} />
            <button className="btn btn-primary" disabled={busy}>{t("save")}</button>
          </form>
          <div className="mt-5 grid gap-3 border-t pt-5">
            {org.verifiedAt && atLeast(mine, "ADMIN") && <button type="button" className="btn" disabled={busy} onClick={() => act(() => unwrap(editing.affiliationConfirmedAt ? api.DELETE("/api/v1/organisations/{slug}/members/{userId}/affiliation", at) : api.PUT("/api/v1/organisations/{slug}/members/{userId}/affiliation", at)))}>{editing.affiliationConfirmedAt ? t("withdraw") : t("confirm")}</button>}
            {editing.userId !== me.profile!.id && canManage(mine, editing.role) && <><button type="button" className="btn btn-danger" disabled={busy} onClick={() => act(() => unwrap(api.DELETE("/api/v1/organisations/{slug}/members/{userId}", at)))}>{t("remove")}</button><p className="hint">{t("remove-hint")}</p></>}
          </div>
        </Modal>
      )}
    </section>
  );
}

function Invite({ org }: { org: Org }) {
  const t = useTranslations("orgs");
  const d = useTranslations("dashboard");
  const format = useFormatter();
  const mine = org.myRole!;
  const allowed = ROLES.filter((r) => canInvite(mine, r));
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("MEMBER");
  const [sent, setSent] = useState<Schemas["Invited"] | null>(null);
  const changed = useMembersChanged(org.slug);
  const { busy, error, run } = useAction();
  const open = useQuery({ queryKey: ["org-invitations", org.slug], refetchInterval: 15_000, queryFn: () => unwrap(api.GET("/api/v1/organisations/{slug}/invitations", { params: { path: { slug: org.slug } } })) });
  return (
    <section className="panel">
      <h2 className="heading">{t("invite")}</h2>
      <p className="mt-1 mb-4 text-muted">{t("invite-text")}</p>
      <form className="grid items-end gap-4 sm:grid-cols-[1.6fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void run(async () => { setSent(await unwrap(api.POST("/api/v1/organisations/{slug}/invitations", { params: { path: { slug: org.slug } }, body: { email, role } }))); setEmail(""); await changed(); }); }}>
        <TextField label={t("email")} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <SelectField label={t("role")} value={role} onChange={(e) => setRole(e.target.value as OrgRole)} options={allowed.map((r) => [r, d(`role-${r}`)] as const)} />
        <button className="btn btn-primary" disabled={busy}>{t("send-invite")}</button>
      </form>
      <p className="hint mt-2">{t(`role-${role}`)}</p>
      <div className="mt-3"><Problem error={error} /></div>
      {sent && <div role="status" className="notice mt-4"><p>{sent.emailed ? t("emailed", { email: sent.invitation.email }) : t("copy-link", { email: sent.invitation.email })}</p><p className="mt-2 break-all"><code>{sent.link}</code></p></div>}
      {!!open.data?.items!.length && (
        <><h3 className="mt-6 mb-1 font-semibold">{t("waiting")}</h3><ul>{open.data.items!.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 border-b py-2"><span className="grow basis-56 break-all">{i.email} <span className="text-muted">{d(`role-${i.role}`)}, {t("until", { date: format.dateTime(new Date(i.expiresAt), { dateStyle: "medium" }) })}</span></span>
            {canInvite(mine, i.role) && <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await unwrap(api.DELETE("/api/v1/organisations/{slug}/invitations/{id}", { params: { path: { slug: org.slug, id: i.id } } })); setSent(null); await changed(); })}>{t("revoke")}</button>}</li>
        ))}</ul></>
      )}
    </section>
  );
}

function Verify({ org }: { org: Org }) {
  const t = useTranslations("orgs");
  const [note, setNote] = useState("");
  const [url, setUrl] = useState(org.website);
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <section id="verification" className="panel scroll-mt-6 border-brass">
      <h2 className="heading">{t("verify")}</h2>
      <p className="mt-1 mb-4 prose-width text-muted">{t("verify-text")}</p>
      {sent ? <p role="status" className="notice">{t("verify-sent")}</p> : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await unwrap(api.POST("/api/v1/organisations/{slug}/verification", { params: { path: { slug: org.slug } }, body: { note, url } })); setSent(true); }); }}>
          <TextArea label={t("verify-note")} hint={t("verify-hint")} required maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          <TextField label={t("verify-url")} type="url" value={url} error={error?.fields.url} onChange={(e) => setUrl(e.target.value)} />
          <Problem error={error} />
          <button className="btn justify-self-start" disabled={busy}>{t("verify-send")}</button>
        </form>
      )}
    </section>
  );
}

function Details({ org }: { org: Org }) {
  const t = useTranslations("orgs");
  const locale = useLocale();
  const lands = useMemo(() => countries(locale), [locale]);
  const [form, setForm] = useState({ name: org.name, country: org.country, website: org.website, summary: org.summary, about: org.about });
  const [saved, setSaved] = useState(false);
  const changed = useMembersChanged(org.slug);
  const { busy, error, run } = useAction();
  const set = (part: Partial<typeof form>) => { setSaved(false); setForm((f) => ({ ...f, ...part })); };
  const admin = atLeast(org.myRole!, "ADMIN");
  return (
    <section className="panel">
      <h2 className="heading mb-4">{t("details")}</h2>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await unwrap(api.PUT("/api/v1/organisations/{slug}", { params: { path: { slug: org.slug } }, body: form })); await changed(); setSaved(true); }); }}>
        <TextField label={t("name")} hint={org.verifiedAt ? t("rename-warning") : undefined} required maxLength={120} readOnly={!admin} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        <SelectField label={t("country")} value={form.country} onChange={(e) => set({ country: e.target.value })} options={lands} />
        <TextField label={t("website")} type="url" value={form.website} error={error?.fields.website} onChange={(e) => set({ website: e.target.value })} />
        <TextField label={t("summary")} maxLength={200} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
        <TextArea label={t("about")} maxLength={5000} value={form.about} onChange={(e) => set({ about: e.target.value })} />
        <Problem error={error} />
        <div className="flex items-center gap-4"><button className="btn btn-primary" disabled={busy}>{t("save")}</button><span role="status">{saved && t("saved")}</span></div>
      </form>
    </section>
  );
}

function Leave({ org }: { org: Org }) {
  const t = useTranslations("orgs");
  const me = useMe();
  const router = useRouter();
  const queries = useQueryClient();
  const [asking, setAsking] = useState<"leave" | "delete" | null>(null);
  const { busy, error, run, setError } = useAction();
  const go = () => run(async () => {
    await unwrap(asking === "delete" ? api.DELETE("/api/v1/organisations/{slug}", { params: { path: { slug: org.slug } } }) : api.DELETE("/api/v1/organisations/{slug}/members/{userId}", { params: { path: { slug: org.slug, userId: me.profile!.id } } }));
    await queries.invalidateQueries({ queryKey: ["me"] });
    router.push("/app/organisations");
  });
  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" className="btn" onClick={() => { setError(null); setAsking("leave"); }}>{t("leave")}</button>
      {org.myRole === "OWNER" && <button type="button" className="btn btn-danger" onClick={() => { setError(null); setAsking("delete"); }}>{t("delete")}</button>}
      <Modal open={asking !== null} onClose={() => setAsking(null)} title={asking === "delete" ? t("delete-title", { name: org.name }) : t("leave-title", { name: org.name })}>
        <p className="mb-4">{asking === "delete" ? t("delete-text") : t("leave-text")}</p>
        <Problem error={error} />
        <button type="button" className="btn btn-danger mt-4" disabled={busy} onClick={go}>{asking === "delete" ? t("delete") : t("leave")}</button>
      </Modal>
    </div>
  );
}
