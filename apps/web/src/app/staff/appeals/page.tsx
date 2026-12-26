"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Queue } from "@/components/staff/queue";
import { api, unwrap } from "@/lib/api/client";

export default function Appeals() {
  const t = useTranslations("staff");
  const format = useFormatter();
  return (
    <Queue name="appeals" load={(page) => unwrap(api.GET("/api/v1/staff/appeals", { params: { query: { page } } }))}
      decide={(id, approve, note) => unwrap(api.POST("/api/v1/staff/appeals/{id}", { params: { path: { id } }, body: { approve, note } }))}
      render={(i) => <><h2 className="heading">{i.displayName}</h2><p className="text-muted">{format.dateTime(new Date(i.createdAt), { dateStyle: "medium" })}</p>
        <p className="mt-2"><strong>{t("suspended-for")}</strong> {i.suspendedReason}</p><p className="mt-2 whitespace-pre-line break-words">{i.message}</p></>} />
  );
}
