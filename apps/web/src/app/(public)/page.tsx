import Link from "next/link";
import { useTranslations } from "next-intl";
import { Catalogue } from "@/components/catalogue";
import { Compare } from "@/components/home/compare";
import { Journey } from "@/components/home/journey";
import { JourneyScene } from "@/components/home/journey-scene";
import { Meeting } from "@/components/home/meeting";
import { Steps } from "@/components/home/steps";
import { Stream } from "@/components/home/stream";
import { WHO } from "@/content/en/home";
import catalogue from "@/content/en/topics.json";

const TOTAL = { fields: catalogue.fields.length, topics: catalogue.fields.flatMap((f) => f.topics).length, skills: catalogue.skills.flatMap((g) => g.skills).length };

export default function Home() {
  const t = useTranslations("home");
  return (
    <>
      <JourneyScene />
      <Stream />
      <section id="how" className="overflow-x-clip py-16 lg:py-28"><div className="wrap">
        <h2 className="section-title max-w-[16ch]">{t("steps-title")}</h2>
        <p className="mt-5 mb-14 max-w-[56ch] text-[1.1rem] text-muted lg:mb-20">{t("steps-lead")}</p>
        <Steps />
      </div></section>

      <section className="night lamp py-16 lg:py-28"><div className="wrap"><Meeting /></div></section>

      <section className="bg-raised py-16 lg:py-24"><div className="wrap">
        <h2 className="section-title max-w-[24ch]">{t("who-title")}</h2>
        <dl className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {WHO.map((w) => <div key={w.who} className="border-t border-edge py-6"><dt className="text-[1.2rem] font-semibold">{w.who}</dt><dd className="mt-1.5 text-muted">{w.gets}</dd></div>)}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/opportunities" className="btn">{t("opportunities-more")}</Link><Link href="/companies" className="btn">{t("industry-more")}</Link><Link href="/universities" className="btn">{t("university-more")}</Link></div>
      </div></section>

      <section className="py-16 lg:py-24"><div className="wrap">
        <h2 className="section-title max-w-[20ch]">{t("compare-title")}</h2>
        <p className="mt-4 mb-10 max-w-[58ch] text-muted">{t("compare-lead")}</p>
        <Compare />
      </div></section>

      <section className="border-t py-16 lg:py-24"><div className="wrap"><Journey /></div></section>

      <section id="index" className="border-t py-16 lg:py-24"><div className="wrap">
        <h2 className="section-title max-w-[24ch]">{t("index-title")}</h2>
        <p className="mt-4 mb-8 max-w-[62ch] text-muted">{t("index-lead", TOTAL)}</p>
        <Catalogue level="h4" />
      </div></section>

      <section className="night lamp"><div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-20 lg:py-32">
        <div><h2 className="section-title max-w-[18ch]">{t("end-title")}</h2><p className="mt-4 max-w-[50ch] text-muted">{t("end-text")}</p></div>
        <Link href="/join" className="btn btn-primary px-7">{t("join")}</Link>
      </div></section>
    </>
  );
}
