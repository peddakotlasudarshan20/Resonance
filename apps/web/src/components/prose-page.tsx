import type { ReactNode } from "react";
import type { ProsePage as Content } from "@/content/en/pages";

export function PageHead({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  return (
    <div className="midnight aurora relative overflow-hidden">
      <div aria-hidden="true" className="drift" />
      <div className="wrap relative pt-36 pb-16 lg:pt-44 lg:pb-24">
        <h1 className="display max-w-[20ch]">{title}</h1>
        <p className="mt-5 max-w-[60ch] text-[1.15rem] text-muted">{intro}</p>
        {children}
      </div>
    </div>
  );
}

export function ProsePage({ content, children }: { content: Content; children?: ReactNode }) {
  return (
    <>
      <PageHead title={content.title} intro={content.intro} />
      <div className="wrap py-14">
        <div className="prose-width grid gap-10">
          {content.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="mb-3 text-[1.45rem]">{s.heading}</h2>
              {s.text?.map((p) => <p key={p} className="mb-3">{p}</p>)}
              {s.list && <ul className="grid list-disc gap-2 ps-5 marker:text-brass">{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
            </section>
          ))}
          {children}
        </div>
      </div>
    </>
  );
}
