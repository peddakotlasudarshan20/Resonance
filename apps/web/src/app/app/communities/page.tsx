"use client";

import { useTranslations } from "next-intl";
import { CommunityList } from "@/components/network/communities";

export default function Communities() {
  const t = useTranslations("network");
  return <><h1 className="title">{t("communities")}</h1><p className="mt-1 mb-6 max-w-[62ch] text-muted">{t("communities-text")}</p><CommunityList member /></>;
}
