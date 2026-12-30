"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { renderSVG } from "uqr";
import { Modal } from "../ui";

/** Two people in one room: one shows this, the other points a phone camera at it and lands on the profile. */
export function MeetInPerson({ id }: { id: string }) {
  const t = useTranslations("network");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}>{t("qr")}</button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("qr-title")}>
        <p>{t("qr-text")}</p>
        {open && <div role="img" aria-label={t("qr-title")} className="mx-auto mt-5 w-64 rounded-md bg-white p-3" dangerouslySetInnerHTML={{ __html: renderSVG(`${location.origin}/app/people/${id}`, { border: 1 }) }} />}
      </Modal>
    </>
  );
}
