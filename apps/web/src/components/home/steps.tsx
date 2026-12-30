import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { StageBar } from "@/components/stages";
import { MATCH, STEPS } from "@/content/en/home";

const Can = ({ children }: { children: string }) => <span className="tag tag-can">{children}</span>;
const Need = ({ children }: { children: string }) => <span className="tag tag-need">{children}</span>;

/** A small still of the screen each step happens on. The words beside it say the same, so it is hidden from screen readers. */
const STILLS: ReactNode[] = [
  <div key="0" className="grid gap-3">
    <div><p className="mb-1.5 text-muted">What I can do</p><div className="flex flex-wrap gap-1.5"><Can>React</Can><Can>AWS</Can><Can>DevOps</Can></div></div>
    <div><p className="mb-1.5 text-muted">What I am looking for</p><div className="flex flex-wrap gap-1.5"><Need>Soil testing</Need><Need>Statistics</Need></div></div>
  </div>,
  <div key="1" className="grid gap-3 sm:grid-cols-2">
    {[MATCH.a, MATCH.b].map((p) => <div key={p.name} className="grid content-start gap-2 rounded-md border bg-surface p-3"><p className="leading-tight font-semibold">{p.name}<span className="block font-normal text-muted">{p.line}</span></p><div className="flex flex-wrap gap-1.5">{p.offers.map((x) => <Can key={x}>{x}</Can>)}{p.needs.map((x) => <Need key={x}>{x}</Need>)}</div></div>)}
  </div>,
  <div key="2" className="rounded-md border bg-surface p-3">
    <p className="font-semibold">Ananya</p><p className="mt-1">I have a model for light in thin films. Could we test it on your bench?</p>
    <div className="mt-3 flex gap-2"><span className="rounded-md bg-primary px-3 pt-1.5 pb-1 font-semibold text-on-primary">Accept</span><span className="rounded-md border border-edge px-3 pt-1.5 pb-1">Decline</span></div>
  </div>,
  <div key="3" className="grid gap-2">
    <p className="max-w-[85%] justify-self-start rounded-md border bg-surface px-3 pt-2 pb-1.5">The laser is free on Thursday.</p>
    <p className="max-w-[85%] justify-self-end rounded-md bg-primary px-3 pt-2 pb-1.5 text-on-primary">Perfect. I will send the numbers tonight.</p>
  </div>,
  <div key="4" className="rounded-md border bg-surface p-3">
    <p className="font-semibold">Light in thin films</p><StageBar step={8} steps={11} className="mt-3" /><p className="mt-2">Experiment under way <span className="text-muted">(8 of 11)</span></p>
  </div>,
];

/** How the whole thing works, in order, each step beside a picture of what you will see. */
export function Steps() {
  const t = useTranslations("home");
  return (
    <ol className="grid">
      {STEPS.map((s, i) => (
        <li key={s.title} className="grid items-center gap-x-12 gap-y-5 border-t py-8 first:border-t-0 md:grid-cols-[1fr_1fr] lg:py-10">
          <div className="grid grid-cols-[2.6rem_1fr] gap-x-3">
            <span aria-hidden="true" className="text-[2.6rem] leading-[.85] font-bold text-brass-text [font-stretch:78%]">{i + 1}</span>
            <div><h3 className="text-[1.45rem]">{s.title}</h3><p className="mt-2 max-w-[46ch] text-muted">{s.text}</p></div>
          </div>
          <div aria-hidden="true" className="rounded-lg bg-raised p-4 text-[.95rem] sm:p-5">{STILLS[i]}</div>
        </li>
      ))}
      <li className="list-none border-t pt-8"><div className="flex flex-wrap gap-3"><Link href="/join" className="btn btn-primary">{t("join")}</Link><Link href="/how-it-works" className="btn">{t("story-more")}</Link></div></li>
    </ol>
  );
}
