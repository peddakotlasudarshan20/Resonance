import Link from "next/link";
import { useTranslations } from "next-intl";
import { Matcher } from "@/components/home/matcher";
import { MATCH, STEPS } from "@/content/en/home";
import { PROVEN, STAGES } from "@/lib/collab";

export default function Home() {
  const t = useTranslations("home");
  const c = useTranslations("collab");
  return (
    <>
      <Matcher />

      <section className="wrap py-16 lg:py-20">
        <h2 className="title max-w-[24ch]">{t("steps-title")}</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="">
              <div className="panel grid h-full grid-cols-[auto_1fr] gap-4">
                <span aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full border border-primary font-semibold text-primary">{i + 1}</span>
                <div><h3 className="heading">{s.title}</h3><p className="mt-2 text-muted">{s.text}</p></div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y bg-surface py-16 lg:py-20">
        <div className="wrap">
          <h2 className="title max-w-[24ch]">{t("match-title")}</h2>
          <p className="mt-4 prose-width text-[1.1rem] text-muted">{t("match-lead")}</p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {[MATCH.a, MATCH.b].map((p) => (
              <div key={p.name} className="panel bg-ground">
                <h3 className="heading">{p.name}</h3>
                <p className="text-muted">{p.line}</p>
                <dl className="mt-4 grid gap-3">
                  <div><dt className="font-semibold">{t("offers")}</dt><dd>{p.offers.join(", ")}</dd></div>
                  <div><dt className="font-semibold">{t("needs")}</dt><dd>{p.needs.join(", ")}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <p className="mt-6 prose-width text-[1.15rem]"><strong>{MATCH.reason[0]}</strong> {MATCH.reason[1]}</p>
          <p className="mt-3 text-muted">{t("match-note")}</p>
        </div>
      </section>

      <section className="midnight py-16 lg:py-20">
        <div className="wrap grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="title">{t("journey-title")}</h2>
            <p className="mt-4 text-[1.1rem] text-muted">{t("journey-lead")}</p>
            <p className="mt-4 text-[1.1rem] text-muted">{t("journey-proof")}</p>
          </div>
          <ol className="grid gap-2">
            {STAGES.map((s, i) => (
              <li key={s} className={` flex items-center gap-4 rounded-md border px-4 py-3 ${i >= PROVEN ? "border-brass bg-raised" : "bg-surface"}`}>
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
          <div key={k} className="panel ">
            <h2 className="title">{t(`${k}-title`)}</h2>
            <p className="mt-4 text-[1.1rem]">{t(`${k}-text`)}</p>
            <p className="mt-4 text-muted">{t(`${k}-control`)}</p>
            <Link href={k === "industry" ? "/companies" : "/universities"} className="btn mt-6">{t(`${k}-more`)}</Link>
          </div>
        ))}
      </section>

      <section className="border-t bg-surface">
        <div className="wrap py-16 text-center lg:py-20">
          <h2 className="title">{t("world-title")}</h2>
          <p className="mx-auto mt-4 max-w-[52ch] text-[1.1rem] text-muted">{t("world-text")}</p>
          <Link href="/join" className="btn btn-primary mt-7">{t("join")}</Link>
        </div>
      </section>
    </>
  );
}
