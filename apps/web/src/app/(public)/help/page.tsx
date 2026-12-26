import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { PAGES } from "@/content/en/pages";

export const metadata: Metadata = { title: PAGES.help.title, description: PAGES.help.intro };

export default function Page() {
  return <ProsePage content={PAGES.help} />;
}
