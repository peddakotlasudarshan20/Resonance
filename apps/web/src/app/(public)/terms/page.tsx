import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { PAGES } from "@/content/en/pages";

export const metadata: Metadata = { title: PAGES.terms.title, description: PAGES.terms.intro };

export default function Page() {
  return <ProsePage content={PAGES.terms} />;
}
