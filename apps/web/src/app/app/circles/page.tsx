"use client";

import { useTranslations } from "next-intl";
import { CirclesPage } from "@/components/circles";

export default function Page() {
  const t = useTranslations("circles");
  return <><h1 className="title">{t("title")}</h1><p className="mt-2 mb-6 max-w-[62ch] text-muted">{t("lead")}</p><CirclesPage /></>;
}
