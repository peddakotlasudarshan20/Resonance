"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { useStaff } from "@/components/staff/session";
import { AskReason, Loading, Problem, SelectField, TextField, useAction } from "@/components/ui";
import { api, unwrap, type Schemas } from "@/lib/api/client";

type Asking = { kind: "remove" | "reset"; person: Schemas["StaffMember"] };

export default function StaffPeople() {
  const t = useTranslations("staff");
  const format = useFormatter();
  const { act } = useStaff();
  const queries = useQueryClient();
  const q = useQuery({ queryKey: ["staff", "people"], queryFn: () => unwrap(api.GET("/api/v1/staff/people")) });
  const [email, setEmail] = useState("");
  const [picked, setPicked] = useState("");
  const [sent, setSent] = useState<Schemas["StaffInvited"] | null>(null);
  const [asking, setAsking] = useState<Asking | null>(null);
  const { busy, error, run } = useAction();
  const reload = () => queries.invalidateQueries({ queryKey: ["staff"] });
  if (q.error) return <Problem error={q.error} />;
  if (!q.data) return <Loading />;
  const role = picked || q.data.grantable[0]?.code || "";
  const below = new Set(q.data.grantable.map((r) => r.code));
  return (
    <div className="grid gap-8">
      <div><h1 className="title mb-2">{t("people")}</h1><p className="prose-width text-muted">{t("people-text")}</p></div>
      <ul>{q.data.staff.map((s) => (
        <li key={s.userId + s.roleCode} className="flex flex-wrap items-center gap-3 border-b py-3"><div className="min-w-0 grow basis-64"><strong>{s.displayName}</strong> <span className="tag">{s.roleName}</span><p className="break-all text-muted">{s.email}. {t("since", { date: format.dateTime(new Date(s.grantedAt), { dateStyle: "medium" }) })}. {s.mfaEnrolled ? t("mfa-on") : t("mfa-off")}</p></div>
          {below.has(s.roleCode) && <>{s.mfaEnrolled && <button type="button" className="btn" onClick={() => setAsking({ kind: "reset", person: s })}>{t("reset-mfa")}</button>}<button type="button" className="btn btn-danger" onClick={() => setAsking({ kind: "remove", person: s })}>{t("remove-role")}</button></>}</li>
      ))}</ul>
      {q.data.grantable.length > 0 && <section className="panel"><h2 className="heading">{t("invite-staff")}</h2><p className="mt-1 mb-4 text-muted">{t("invite-staff-text")}</p>
        <form className="grid items-end gap-4 sm:grid-cols-[1.6fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); void run(async () => { setSent(await act(() => unwrap(api.POST("/api/v1/staff/invitations", { body: { email, roleCode: role } })))); setEmail(""); await reload(); }); }}>
          <TextField label={t("email")} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /><SelectField label={t("role")} value={role} onChange={(e) => setPicked(e.target.value)} options={q.data.grantable.map((r) => [r.code, r.name] as const)} /><button className="btn btn-primary" disabled={busy}>{t("send")}</button></form>
        <p className="hint mt-2">{q.data.grantable.find((r) => r.code === role)?.description}</p><div className="mt-3"><Problem error={error} /></div>
        {sent && <div role="status" className="notice mt-4"><p>{sent.emailed ? t("staff-emailed") : t("staff-copy")}</p><p className="mt-2 break-all"><code>{sent.link}</code></p></div>}
        {q.data.invitations.length > 0 && <ul className="mt-5">{q.data.invitations.map((i) => <li key={i.id} className="flex flex-wrap items-center gap-3 border-b py-2"><span className="grow break-all">{i.email} <span className="text-muted">{i.roleCode}, {t("until", { date: format.dateTime(new Date(i.expiresAt), { dateStyle: "medium", timeStyle: "short" }) })}</span></span>
          {below.has(i.roleCode) && <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await act(() => unwrap(api.DELETE("/api/v1/staff/invitations/{id}", { params: { path: { id: i.id } } }))); setSent(null); await reload(); })}>{t("revoke")}</button>}</li>)}</ul>}</section>}
      <AskReason open={asking !== null} onClose={() => setAsking(null)} danger title={asking ? `${asking.kind === "remove" ? t("remove-role") : t("reset-mfa")}: ${asking.person.displayName}` : ""} label={t("reason")} action={asking?.kind === "reset" ? t("reset-mfa") : t("remove-role")}
        onSubmit={async (reason) => { const { kind, person } = asking!; await act(() => unwrap(kind === "remove" ? api.POST("/api/v1/staff/people/{userId}/roles/{roleCode}/remove", { params: { path: { userId: person.userId, roleCode: person.roleCode } }, body: { reason } }) : api.POST("/api/v1/staff/people/{userId}/reset-mfa", { params: { path: { userId: person.userId } }, body: { reason } }))); await reload(); }} />
    </div>
  );
}
