"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { Queue } from "@/components/staff/queue";
import { api, unwrap } from "@/lib/api/client";

export default function Reports() {
  const t = useTranslations("staff");
  const r = useTranslations("report");
  const format = useFormatter();
  return (
    <Queue name="reports" load={(page) => unwrap(api.GET("/api/v1/staff/reports", { params: { query: { page } } }))}
      decide={(id, approve, note) => unwrap(api.POST("/api/v1/staff/reports/{id}", { params: { path: { id } }, body: { approve, note } }))}
      render={(i) => <>
        <h2 className="heading">{r(i.reason)}: {i.subject}</h2>
        <p className="text-muted">{t("from-person", { name: i.reporter ?? t("former") })}, {format.dateTime(new Date(i.createdAt), { dateStyle: "medium", timeStyle: "short" })}</p>
        <p className="mt-2 whitespace-pre-line break-words">{i.details}</p>
        {i.subjectUserId && <p className="mt-2"><Link className="link" href={`/app/people/${i.subjectUserId}`}>{t("open-profile")}</Link></p>}
      </>} />
  );
}
