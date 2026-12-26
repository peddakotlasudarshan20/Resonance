import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { NotOpenYet } from "@/components/not-open-yet";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("soon"))("opportunities-title") };
}

export default function Page() {
  return <NotOpenYet kind="opportunities" />;
}
