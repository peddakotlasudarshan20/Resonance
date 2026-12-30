import Link from "next/link";
import { useTranslations } from "next-intl";
import { Catalogue } from "@/components/catalogue";
import { Hero } from "@/components/home/hero";
import { Journey } from "@/components/home/journey";
import { Steps } from "@/components/home/steps";
import { WHO } from "@/content/en/home";
import catalogue from "@/content/en/topics.json";

const TOTAL = { fields: catalogue.fields.length, topics: catalogue.fields.flatMap((f) => f.topics).length, skills: catalogue.skills.flatMap((g) => g.skills).length };

export default function Home() {
  const t = useTranslations("home");
  return (
    <>
      <Hero />
      <section id="how" className="border-t py-14 lg:py-20"><div className="wrap">
        <h2 className="section-title max-w-[22ch]">{t("steps-title")}</h2>
        <p className="mt-4 max-w-[60ch] text-muted">{t("steps-lead")}</p>
        <div className="mt-4"><Steps /></div>
      </div></section>

      <section className="bg-raised py-14 lg:py-20"><div className="wrap">
        <h2 className="section-title max-w-[24ch]">{t("who-title")}</h2>
        <dl className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {WHO.map((w) => <div key={w.who} className="border-t border-edge py-5"><dt className="text-[1.2rem] font-bold">{w.who}</dt><dd className="mt-1 text-muted">{w.gets}</dd></div>)}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3"><Link href="/companies" className="btn">{t("industry-more")}</Link><Link href="/universities" className="btn">{t("university-more")}</Link></div>
      </div></section>

      <section id="index" className="py-14 lg:py-20"><div className="wrap">
        <h2 className="section-title max-w-[24ch]">{t("index-title")}</h2>
        <p className="mt-4 mb-8 max-w-[62ch] text-muted">{t("index-lead", TOTAL)}</p>
        <Catalogue level="h4" />
      </div></section>

      <section className="border-t py-14 lg:py-20"><div className="wrap"><Journey /></div></section>

      <section className="band"><div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-14 lg:py-20">
        <div><h2 className="section-title max-w-[20ch]">{t("end-title")}</h2><p className="mt-3 max-w-[50ch] text-muted">{t("end-text")}</p></div>
        <Link href="/join" className="btn btn-primary px-7">{t("join")}</Link>
      </div></section>
    </>
  );
}
