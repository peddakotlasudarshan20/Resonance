"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Loading, Problem, useAction } from "@/components/ui";
import { api, unwrap } from "@/lib/api/client";
import { nextStep, useSession } from "@/lib/session";

/** The token arrives after '#'. It waits in this tab's storage while the person signs in. */
export default function StaffInvite() {
  const t = useTranslations("staff");
  const router = useRouter();
  const { user, me, refresh } = useSession();
  const [token, setToken] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  useEffect(() => {
    if (location.hash.length > 1) { sessionStorage.setItem("staff-invite", location.hash.slice(1)); history.replaceState(null, "", location.pathname); }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(sessionStorage.getItem("staff-invite") ?? "");
  }, []);
  useEffect(() => {
    if (user === null) router.replace("/sign-in?next=/staff-invite");
    else if (me && nextStep(me)) router.replace(`${nextStep(me)}?next=/staff-invite`);
  }, [user, me, router]);
  if (token === null || !me || nextStep(me)) return <Loading />;
  return (
    <div className="grid gap-5"><h1 className="title">{t("accept-title")}</h1><p>{token ? t("accept-text", { email: me.email }) : t("accept-missing")}</p><Problem error={error} />
      {token && <button type="button" className="btn btn-primary" disabled={busy} onClick={() => run(async () => { await unwrap(api.POST("/api/v1/staff/invitations/accept", { body: { token } })); sessionStorage.removeItem("staff-invite"); await refresh(); router.push("/staff"); })}>{t("accept")}</button>}</div>
  );
}
