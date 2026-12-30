import Link from "next/link";
import { useTranslations } from "next-intl";
import catalogue from "@/content/en/topics.json";

const SKILLS = catalogue.skills.flatMap((g) => g.skills), TOPICS = catalogue.fields.flatMap((f) => f.topics);
/** Every n-th name, so one row shows the breadth and not forty programming languages in a row. */
const mix = (list: string[], step: number) => Array.from({ length: 34 }, (_, i) => list[(i * step) % list.length]!);
const ROWS = [mix(SKILLS, 29), mix(TOPICS, 23)];

/** The breadth of the index in motion. The complete list is further down, so this is hidden from screen readers. */
export function Stream() {
  const t = useTranslations("home");
  return (
    <section className="night stream-hold overflow-hidden border-t py-8">
      <div aria-hidden="true" className="grid gap-3">
        {ROWS.map((row, i) => (
          <div key={i} className={`stream ${i ? "stream-back" : ""}`}>
            {[0, 1].map((copy) => <span key={copy} className="flex">{row.map((x) => <span key={x} className={`px-5 text-[1.35rem] whitespace-nowrap ${i ? "text-need" : "text-brass-text"}`}>{x}</span>)}</span>)}
          </div>
        ))}
      </div>
      <p className="wrap mt-6 text-center"><Link href="#index" className="link inline-flex min-h-11 items-center">{t("stream-all")}</Link></p>
    </section>
  );
}
