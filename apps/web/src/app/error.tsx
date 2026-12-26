"use client";

import { useTranslations } from "next-intl";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("ui");
  return <main className="grid min-h-[60dvh] place-items-center p-6 text-center"><div><h1 className="title">{t("broke")}</h1><p className="mt-3 text-muted">{t("broke-text")}</p><button type="button" className="btn btn-primary mt-6" onClick={reset}>{t("retry")}</button></div></main>;
}
