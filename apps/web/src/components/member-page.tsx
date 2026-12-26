"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { api, unwrap } from "@/lib/api/client";
import { AskButton } from "./ask";
import { ProfileView } from "./profile-view";
import { ReportDialog } from "./report-dialog";
import { Loading, Modal, Problem, useAction } from "./ui";

export function MemberPage({ signedIn, myId }: { signedIn: boolean; myId?: string }) {
  const t = useTranslations("people");
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queries = useQueryClient();
  const [asking, setAsking] = useState<"block" | "report" | null>(null);
  const { busy, error, run } = useAction();
  const member = useQuery({ queryKey: ["member", id], queryFn: () => unwrap(api.GET("/api/v1/members/{id}", { params: { path: { id } } })) });
  if (member.error) return <Problem error={member.error} />;
  if (!member.data) return <Loading />;
  return (
    <>
      <ProfileView profile={member.data} />
      {signedIn && myId !== id && (
        <div className="mt-10 border-t pt-6">
          <div className="flex flex-wrap gap-3">
            <AskButton toId={id} name={member.data.displayName} />
            <button type="button" className="btn" onClick={() => setAsking("block")}>{t("block")}</button>
            <button type="button" className="btn" onClick={() => setAsking("report")}>{t("report")}</button>
          </div>
          <Modal open={asking === "block"} onClose={() => setAsking(null)} title={t("block-title", { name: member.data.displayName })}>
            <p>{t("block-text")}</p>
            <Problem error={error} />
            <button type="button" className="btn btn-danger mt-5" disabled={busy} onClick={() => run(async () => { await unwrap(api.PUT("/api/v1/me/blocks/{userId}", { params: { path: { userId: id } } })); queries.removeQueries({ queryKey: ["member", id] }); router.push("/app/people"); })}>{t("block")}</button>
          </Modal>
          <ReportDialog open={asking === "report"} onClose={() => setAsking(null)} name={member.data.displayName} subject={{ userId: id }} />
        </div>
      )}
    </>
  );
}
