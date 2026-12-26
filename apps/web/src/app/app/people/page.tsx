"use client";

import { useTranslations } from "next-intl";
import { PeopleSearch } from "@/components/people-search";

export default function People() {
  const t = useTranslations("people");
  return <><h1 className="title mb-6">{t("title")}</h1><PeopleSearch base="/app/people" /></>;
}
