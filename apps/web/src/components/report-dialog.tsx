"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { api, unwrap, type Schemas } from "@/lib/api/client";
import { Modal, Problem, SelectField, TextArea, useAction } from "./ui";

const REASONS = ["FAKE_ACCOUNT", "IMPERSONATION", "HARASSMENT", "SPAM", "COPYRIGHT", "OTHER"] as const;

export function ReportDialog({ open, onClose, name, subject, about }: { open: boolean; onClose: () => void; name: string; subject: { userId?: string; organisationId?: string }; /** What on their page this is about; a moderator needs it to find it. */ about?: string }) {
  const t = useTranslations("report");
  const [reason, setReason] = useState<Schemas["ReportInput"]["reason"]>("FAKE_ACCOUNT");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <Modal open={open} onClose={() => { setSent(false); onClose(); }} title={t("title", { name })}>
      {sent ? <p role="status">{t("sent")}</p> : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await unwrap(api.POST("/api/v1/reports", { body: { ...subject, reason, details: about ? `${about}\n\n${details}` : details } })); setSent(true); setDetails(""); }); }}>
          <SelectField label={t("reason")} value={reason} onChange={(e) => setReason(e.target.value as typeof reason)} options={REASONS.map((r) => [r, t(r)] as const)} />
          <TextArea label={t("details")} hint={t("details-hint")} required maxLength={1600} value={details} onChange={(e) => setDetails(e.target.value)} />
          <Problem error={error} />
          <button className="btn btn-primary" disabled={busy}>{t("send")}</button>
        </form>
      )}
    </Modal>
  );
}
