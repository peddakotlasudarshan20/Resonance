import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { PAGES } from "@/content/en/pages";

export const metadata: Metadata = { title: PAGES.copyright.title, description: PAGES.copyright.intro };

export default function Page() {
  return <ProsePage content={PAGES.copyright} />;
}
