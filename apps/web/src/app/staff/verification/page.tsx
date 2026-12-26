"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Queue } from "@/components/staff/queue";
import { api, unwrap } from "@/lib/api/client";

export default function Verification() {
  const people = useTranslations("people");
  const format = useFormatter();
  return (
    <Queue name="verification" load={(page) => unwrap(api.GET("/api/v1/staff/verification", { params: { query: { page } } }))}
      decide={(id, approve, note) => unwrap(api.POST("/api/v1/staff/verification/{id}", { params: { path: { id } }, body: { approve, note } }))}
      render={(i) => <><h2 className="heading">{i.subject}: {people(`kind-${i.kind}`)}</h2><p className="text-muted break-all">{i.email}, {format.dateTime(new Date(i.createdAt), { dateStyle: "medium" })}</p>
        <p className="mt-2 whitespace-pre-line break-words">{i.evidenceNote}</p>{i.evidenceUrl && <p className="mt-2"><a className="link break-all" href={i.evidenceUrl} target="_blank" rel="noopener noreferrer nofollow">{i.evidenceUrl}</a></p>}</>} />
  );
}
