import Link from "next/link";
import { Fragment } from "react";
import { useTranslations } from "next-intl";
import { Matcher } from "@/components/home/matcher";
import { LogoMark } from "@/components/logo";
import { Globe } from "@/components/three/globe";
import { Tilt } from "@/components/tilt";
import { MATCH, STEPS } from "@/content/en/home";
import { PROVEN, STAGES } from "@/lib/collab";

const TILES = [{ span: "lg:col-span-7", colour: "tile-marigold" }, { span: "lg:col-span-5", colour: "tile-mint" }, { span: "lg:col-span-5", colour: "tile-rose" }, { span: "lg:col-span-7", colour: "tile-emerald" }] as const;

export default function Home() {
  const t = useTranslations("home");
  const c = useTranslations("collab");
  return (
    <>
      <Matcher />

      <section className="wrap py-20 lg:py-32">
        <h2 className="display max-w-[16ch]">{t("steps-title")}</h2>
        <ol className="mt-12 grid gap-5 lg:grid-cols-12">
          {STEPS.map((s, i) => (
            <li key={s.title} className={`rise ${TILES[i]!.span}`}>
              <Tilt className={`tile ${TILES[i]!.colour} flex h-full min-h-72 flex-col justify-between gap-10`}>
                <span aria-hidden="true" className="tile-number pop self-start">{i + 1}</span>
                <div><h3 className="text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)]">{s.title}</h3><p className="mt-3 max-w-[52ch] text-[1.08rem]">{s.text}</p></div>
              </Tilt>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface py-20 lg:py-32">
        <div className="wrap">
          <div className="grid items-end gap-6 lg:grid-cols-[1.3fr_1fr]">
            <h2 className="display">{t("match-title")}</h2>
            <p className="text-[1.15rem] text-muted">{t("match-lead")}</p>
          </div>
          <div className="mt-14 grid items-stretch gap-5 lg:grid-cols-[1fr_auto_1fr] lg:gap-0">
            {[MATCH.a, MATCH.b].map((p, i) => (
              <Fragment key={p.name}>
                {i === 1 && <div aria-hidden="true" className="grid place-items-center text-primary max-lg:-my-9 lg:-mx-7"><span className="z-10 grid h-20 w-20 place-items-center rounded-full border-4 border-surface bg-primary text-on-primary"><LogoMark className="h-10 w-10" /></span></div>}
                <Tilt className="panel lift bg-ground lg:px-12 lg:py-10">
                  <h3 className="pop text-[2rem]">{p.name}</h3>
                  <p className="text-muted">{p.line}</p>
                  <dl className="mt-7 grid gap-5">
                    {([["offers", p.offers], ["needs", p.needs]] as const).map(([k, list]) => (
                      <div key={k}><dt className="font-semibold">{t(k)}</dt>{list.map((x) => <dd key={x} className={`tag mt-2 mr-2 px-4 py-1.5 text-[1rem] ${k === "offers" ? "border-primary" : "border-dashed border-edge"}`}>{x}</dd>)}</div>
                    ))}
                  </dl>
                </Tilt>
              </Fragment>
            ))}
          </div>
          <p className="mx-auto mt-10 prose-width text-center text-[1.2rem]"><strong>{MATCH.reason[0]}</strong> {MATCH.reason[1]}</p>
          <p className="mt-3 text-center text-muted">{t("match-note")}</p>
        </div>
      </section>

      <section className="midnight aurora py-20 lg:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="display">{t("journey-title")}</h2>
            <p className="mt-4 text-[1.1rem] text-muted">{t("journey-lead")}</p>
            <p className="mt-4 text-[1.1rem] text-muted">{t("journey-proof")}</p>
          </div>
          <ol className="grid gap-2">
            {STAGES.map((s, i) => (
              <li key={s} className={`rise flex items-center gap-4 rounded-full border px-6 py-3.5 ${i >= PROVEN ? "border-brass bg-raised" : "bg-surface"}`}>
                <span aria-hidden="true" className="w-6 text-end text-muted tabular-nums">{i + 1}</span>
                <span className="grow font-semibold">{c(`stage-${s}`)}</span>
                {i >= PROVEN && <span className="text-[.92rem] text-brass-text">{t("needs-evidence")}</span>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap grid gap-6 py-20 lg:grid-cols-2 lg:py-28">
        {(["industry", "university"] as const).map((k) => (
          <div key={k} className="rise"><Tilt className={`tile h-full ${k === "industry" ? "tile-emerald" : "tile-marigold"}`}>
            <h2 className="display">{t(`${k}-title`)}</h2>
            <p className="mt-6 text-[1.15rem]">{t(`${k}-text`)}</p>
            <p className="mt-4">{t(`${k}-control`)}</p>
            <Link href={k === "industry" ? "/companies" : "/universities"} className="btn mt-8">{t(`${k}-more`)}</Link>
          </Tilt></div>
        ))}
      </section>

      <section className="midnight aurora relative overflow-hidden">
        <div aria-hidden="true" className="drift" />
        <div className="wrap relative grid items-center gap-10 py-16 lg:grid-cols-2">
          <figure>
            <Globe className="mx-auto aspect-square w-full max-w-[540px]" />
            <figcaption className="mt-3 text-center text-muted">{t("world-note")}</figcaption>
          </figure>
          <div>
            <h2 className="display shine">{t("world-title")}</h2>
            <p className="mt-5 max-w-[42ch] text-[1.15rem] text-muted">{t("world-text")}</p>
            <Link href="/join" className="btn btn-primary mt-7">{t("join")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
