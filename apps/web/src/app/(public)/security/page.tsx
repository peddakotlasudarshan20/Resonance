import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";
import { PAGES } from "@/content/en/pages";

export const metadata: Metadata = { title: PAGES.security.title, description: PAGES.security.intro };

export default function Page() {
  return <ProsePage content={PAGES.security} />;
}
