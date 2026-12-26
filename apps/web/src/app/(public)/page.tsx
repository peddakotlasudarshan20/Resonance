import Link from "next/link";
import { useTranslations } from "next-intl";
import { Figure } from "@/components/figure";
import { FieldNeeds } from "@/components/home/fields";
import { Journey } from "@/components/home/journey";
import { HeroTuner } from "@/components/home/tuner";
import { Globe } from "@/components/three/globe";
import { Tilt } from "@/components/tilt";
import { MATCH, SITUATIONS, STORY } from "@/content/en/home";
import { modeOf } from "@/lib/fields";

export default function Home() {
  const t = useTranslations("home");
  return (
    <>
      <HeroTuner />

      <section className="wrap py-20 lg:py-28">
        <h2 className="title max-w-[22ch]">{t("problem-title")}</h2>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SITUATIONS.map((s) => (
            <li key={s.who} className="rise">
              <Tilt className="panel lift grid h-full content-start gap-2 text-[1.08rem]">
                <span className="heading font-semibold">{s.who}</span> <span>{s.has}</span> <span className="mt-1 border-t pt-3 text-muted">{s.needs}</span>
              </Tilt>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y bg-surface py-20 lg:py-28">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.7fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="title">{t("story-title")}</h2>
            <p className="mt-4 text-[1.1rem] text-muted">{t("story-lead")}</p>
            <Link href="/how-it-works" className="btn mt-6">{t("story-more")}</Link>
          </div>
          <ol className="border-s-2 border-silver">
            {STORY.map((s) => (
              <li key={s.step} className="rise relative pb-6 ps-8 last:pb-0">
                <span aria-hidden="true" className="absolute -start-[7px] top-2 h-3 w-3 rounded-full bg-brass" />
                <div className="panel"><h3 className="heading">{s.step}</h3>
                <p className="mt-1.5 max-w-[60ch]">{s.text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap py-20 lg:py-28">
        <h2 className="title">{t("fields-title")}</h2>
        <p className="mt-4 mb-10 prose-width text-[1.1rem] text-muted">{t("fields-lead")}</p>
        <FieldNeeds />
      </section>

      <section className="border-y bg-surface py-20 lg:py-28">
        <div className="wrap">
          <h2 className="title max-w-[24ch]">{t("match-title")}</h2>
          <p className="mt-4 prose-width text-[1.1rem] text-muted">{t("match-lead")}</p>
          <div className="mt-10 grid items-stretch gap-4 md:grid-cols-[1fr_9rem_1fr]">
            {[MATCH.a, MATCH.b].map((p, i) => (
              <Tilt key={p.name} className={`panel lift ${i ? "md:order-3" : ""}`}>
                <h3 className="heading">{p.name}</h3>
                <p className="text-muted">{p.line}</p>
                <dl className="mt-4 grid gap-3">
                  <div><dt className="font-semibold">{t("offers")}</dt><dd>{p.offers.join(", ")}</dd></div>
                  <div><dt className="font-semibold">{t("needs")}</dt><dd>{p.needs.join(", ")}</dd></div>
                  <div><dt className="font-semibold">{t("wants")}</dt><dd>{p.wants}</dd></div>
                </dl>
              </Tilt>
            ))}
            <div className="grid place-items-center md:order-2"><Figure modes={[modeOf("physics"), modeOf("electronics")]} className="h-32 w-32 text-brass-text" stroke={1.5} /></div>
          </div>
          <ul className="mt-8 grid gap-x-10 gap-y-5 md:grid-cols-2">
            {MATCH.reasons.map(([title, text]) => <li key={title}><h3 className="font-semibold">{title}</h3><p className="text-muted">{text}</p></li>)}
          </ul>
          <p className="notice notice-brass mt-8 prose-width">{t("match-note")}</p>
        </div>
      </section>

      <section className="midnight aurora py-20 lg:py-24">
        <div className="wrap">
          <h2 className="title max-w-[24ch]">{t("journey-title")}</h2>
          <p className="mt-4 prose-width text-[1.1rem] text-muted">{t("journey-lead")}</p>
          <Journey />
        </div>
      </section>

      <section className="wrap grid gap-6 py-20 lg:grid-cols-2 lg:py-28">
        {(["industry", "university"] as const).map((k) => (
          <div key={k} className="panel lift rise">
            <h2 className="title">{t(`${k}-title`)}</h2>
            <p className="mt-4 text-[1.1rem]">{t(`${k}-text`)}</p>
            <p className="mt-4 text-muted">{t(`${k}-control`)}</p>
            <Link href={k === "industry" ? "/companies" : "/universities"} className="btn mt-6">{t(`${k}-more`)}</Link>
          </div>
        ))}
      </section>

      <section className="midnight aurora overflow-hidden">
        <div className="wrap relative grid items-center gap-10 py-16 lg:grid-cols-2">
          <figure>
            <Globe className="mx-auto aspect-square w-full max-w-[540px]" />
            <figcaption className="mt-3 text-center text-muted">{t("world-note")}</figcaption>
          </figure>
          <div>
            <h2 className="display">{t("world-title")}</h2>
            <p className="mt-5 max-w-[42ch] text-[1.15rem] text-muted">{t("world-text")}</p>
            <Link href="/join" className="btn btn-primary mt-7">{t("join")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
