"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Loading, Problem, useAction } from "@/components/ui";
import { call } from "@/lib/api/client";
import { useOrgNetwork, useRefresh } from "@/lib/network";

/** Where "Follow" on a public page leads, after signing in or joining if that was needed. */
export default function FollowPage() {
  const t = useTranslations("network");
  const { slug } = useParams<{ slug: string }>();
  const network = useOrgNetwork(slug);
  const refresh = useRefresh();
  const { busy, error, run } = useAction();
  const [done, setDone] = useState(false);
  const started = useRef(false);
  const set = (on: boolean) => run(async () => { await call(on ? "PUT" : "DELETE", `/organisations/${slug}/follow`); await refresh("org-network", "feed"); setDone(true); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (network.data && !started.current) { started.current = true; if (!network.data.following) void set(true); } }, [network.data]);
  if (error ?? network.error) return <Problem error={error ?? network.error} />;
  if (!network.data || (!done && !network.data.following)) return <Loading />;
  return (
    <div className="panel mx-auto max-w-xl">
      <h1 className="title">{network.data.following ? t("following-title") : t("unfollowed-title")}</h1>
      <p className="mt-2 text-muted">{network.data.following ? t("following-text") : t("unfollowed-text")}</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href={`/organisations/${slug}`} className="btn btn-primary">{t("back-to-org")}</Link><button type="button" className="btn" disabled={busy} onClick={() => void set(!network.data!.following)}>{network.data.following ? t("unfollow") : t("follow")}</button></div>
    </div>
  );
}
