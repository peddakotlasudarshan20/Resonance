import { useTranslations } from "next-intl";
import { COMPARE } from "@/content/en/home";

/** What each kind of tool is made for. Kinds, not brands, and only what is true of the kind. */
export function Compare() {
  const t = useTranslations("home");
  const last = COMPARE.kinds.length - 1; // Resonance: shown first, so that a phone shows it without scrolling
  const order = [last, ...COMPARE.kinds.keys()].slice(0, last + 1);
  const mark = (yes: boolean | "part") => yes === true ? <svg viewBox="0 0 16 16" className="mx-auto h-5 w-5 text-brass-text" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8.500l3.500 3.500L13 4.500" /></svg> : <span aria-hidden="true" className="text-muted">{yes === "part" ? "~" : "–"}</span>;
  return (
    <div role="region" aria-label={t("compare-title")} tabIndex={0} className="relative overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-start">
        <thead><tr><th scope="col" className="py-3 pe-4 text-start font-semibold">{t("compare-need")}</th>{order.map((i) => <th key={i} scope="col" className={`px-3 py-3 text-center font-semibold ${i === last ? "rounded-t-md bg-can text-brass-text" : ""}`}>{COMPARE.kinds[i]}</th>)}</tr></thead>
        <tbody>{COMPARE.rows.map((r) => (
          <tr key={r.need} className="border-t"><th scope="row" className="py-3.5 pe-4 text-start font-normal">{r.need}</th>{order.map((i) => <td key={i} className={`px-3 text-center ${i === last ? "bg-can" : ""}`}>{mark(r.has[i]!)}<span className="sr-only">{t(r.has[i] === true ? "yes" : r.has[i] === "part" ? "partly" : "no")}</span></td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
