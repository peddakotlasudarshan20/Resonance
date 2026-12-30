"use client";

import { useTranslations } from "next-intl";
import { OpportunityList } from "@/components/network/opportunity";

export default function Opportunities() {
  const t = useTranslations("network");
  return <><h1 className="title">{t("opportunities")}</h1><p className="mt-1 mb-6 max-w-[62ch] text-muted">{t("opportunities-text")}</p><OpportunityList member /></>;
}
