"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import tracks from "@/content/en/tracks.json";

/** The stages of a project, which depend on the kind of work. Choosing another kind shows its own list. */
export function Journey() {
  const t = useTranslations("home");
  const [code, setCode] = useState("SOFTWARE");
  const track = tracks.find((x) => x.code === code)!;
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
      <div>
        <h2 className="section-title">{t("journey-title")}</h2>
        <p className="mt-4 max-w-[52ch] text-muted">{t("journey-lead")}</p>
        <fieldset className="mt-6"><legend className="mb-3 font-semibold">{t("journey-choose")}</legend><div className="flex flex-wrap gap-2">
          {tracks.map((x) => <label key={x.code} className="chip"><input type="radio" name="track" className="sr-only" checked={x.code === code} onChange={() => setCode(x.code)} />{x.name}</label>)}
        </div></fieldset>
      </div>
      <div aria-live="polite">
        <p className="font-semibold">{track.description}.</p>
        <ol className="mt-3">
          {track.stages.map((s, i) => (
            <li key={s.name} className="flex items-baseline gap-4 border-t py-2.5">
              <span aria-hidden="true" className="w-5 text-end text-muted tabular-nums">{i + 1}</span>
              <span className="grow">{s.name}</span>
              {s.evidence && <span className="tag tag-need">{t("needs-evidence")}</span>}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-muted">{t("journey-proof")}</p>
      </div>
    </div>
  );
}
