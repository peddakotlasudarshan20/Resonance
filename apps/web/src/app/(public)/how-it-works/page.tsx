import type { Metadata } from "next";
import { PageHead } from "@/components/prose-page";
import { Steps } from "@/components/home/steps";
import { PAGES } from "@/content/en/pages";

export const metadata: Metadata = { title: PAGES.how.title, description: PAGES.how.intro };

export default function Page() {
  const { title, intro, sections } = PAGES.how;
  return (
    <>
      <PageHead title={title} intro={intro} />
      <div className="wrap py-6"><Steps /></div>
      <div className="border-t bg-raised"><div className="wrap grid gap-x-12 gap-y-10 py-14 md:grid-cols-2">
        {sections.map((s) => <section key={s.heading}><h2 className="mb-3 text-[1.4rem]">{s.heading}</h2><ul className="grid">{s.list.map((l) => <li key={l} className="border-t border-edge/40 py-2.5">{l}</li>)}</ul></section>)}
      </div></div>
    </>
  );
}
