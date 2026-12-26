import Link from "next/link";
import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { FieldExplorer } from "@/components/home/field-explorer";
import { Matcher } from "@/components/home/matcher";
import { Story } from "@/components/home/story";
import { LogoMark } from "@/components/logo";
import { Globe } from "@/components/three/globe";
import { Tilt } from "@/components/tilt";
import { MATCH } from "@/content/en/home";
import { PROVEN, STAGES } from "@/lib/collab";

export default function Home() {
  const t = useTranslations("home");
  const c = useTranslations("collab");
  return (
    <>
      <Matcher />

      <Story />
      <FieldExplorer />

      <section className="overflow-x-clip bg-surface py-16 lg:py-24">
        <div className="wrap">
          <div className="grid items-end gap-5 lg:grid-cols-[1.3fr_1fr]">
            <h2 className="section-title max-w-[22ch]">{t("match-title")}</h2>
            <p className="text-muted">{t("match-lead")}</p>
          </div>
          <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-[1fr_auto_1fr] lg:gap-0">
            {[MATCH.a, MATCH.b].map((p, i) => (
              <Fragment key={p.name}>
                {i === 1 && <div aria-hidden="true" className="grid place-items-center text-primary max-lg:-my-9 lg:-mx-7"><span className="land z-10 grid h-16 w-16 place-items-center rounded-full border-4 border-surface bg-primary text-on-primary"><LogoMark className="h-8 w-8" /></span></div>}
                <div className={i ? "meet-end" : "meet-start"}><Tilt className="panel lift h-full bg-ground lg:px-10 lg:py-8">
                  <h3 className="pop text-[1.35rem]">{p.name}</h3>
                  <p className="text-muted">{p.line}</p>
                  <dl className="mt-5 grid gap-4">
                    {([["offers", p.offers], ["needs", p.needs]] as const).map(([k, list]) => (
                      <div key={k}><dt className="font-semibold">{t(k)}</dt>{list.map((x) => <dd key={x} className={`tag mt-2 mr-2 px-3 py-1 ${k === "offers" ? "border-primary" : "border-dashed border-edge"}`}>{x}</dd>)}</div>
                    ))}
                  </dl>
                </Tilt></div>
              </Fragment>
            ))}
          </div>
          <p className="mx-auto mt-8 prose-width text-center"><strong>{MATCH.reason[0]}</strong> {MATCH.reason[1]}</p>
          <p className="mt-3 text-center text-muted">{t("match-note")}</p>
        </div>
      </section>

      <section className="midnight aurora py-16 lg:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="section-title">{t("journey-title")}</h2>
            <p className="mt-4 text-muted">{t("journey-lead")}</p>
            <p className="mt-4 text-muted">{t("journey-proof")}</p>
          </div>
          <ol className="grid gap-2">
            {STAGES.map((s, i) => (
              <li key={s} className={`rise relative flex items-center gap-4 overflow-clip rounded-md border bg-surface px-5 py-2.5 transition-transform duration-200 hover:translate-x-2 ${i >= PROVEN ? "border-brass" : ""}`}>
                <span aria-hidden="true" className="stage-fill" style={{ width: `${((i + 1) / STAGES.length) * 100}%` }} />
                <span aria-hidden="true" className="relative w-6 text-end text-muted tabular-nums">{i + 1}</span>
                <span className="relative grow font-medium">{c(`stage-${s}`)}</span>
                {i >= PROVEN && <span className="relative text-[.9rem] text-brass-text">{t("needs-evidence")}</span>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap grid gap-5 py-16 lg:grid-cols-2 lg:py-24">
        {(["industry", "university"] as const).map((k) => (
          <div key={k} className="rise"><Tilt className={`tile h-full ${k === "industry" ? "tile-sky" : "tile-coral"}`}>
            <h2 className="section-title">{t(`${k}-title`)}</h2>
            <p className="mt-3">{t(`${k}-text`)}</p>
            <p className="mt-3">{t(`${k}-control`)}</p>
            <Link href={k === "industry" ? "/companies" : "/universities"} className="btn mt-6">{t(`${k}-more`)}</Link>
          </Tilt></div>
        ))}
      </section>

      <section className="midnight aurora relative overflow-hidden">
        <div aria-hidden="true" className="drift" />
        <div className="wrap relative grid items-center gap-10 py-16 lg:grid-cols-2">
          <figure>
            <Globe className="mx-auto aspect-square w-full max-w-[480px]" />
            <figcaption className="mt-3 text-center text-muted">{t("world-note")}</figcaption>
          </figure>
          <div>
            <h2 className="section-title shine">{t("world-title")}</h2>
            <p className="mt-4 max-w-[46ch] text-muted">{t("world-text")}</p>
            <Link href="/join" className="btn btn-primary mt-7">{t("join")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
