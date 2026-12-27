"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import tracks from "@/content/en/tracks.json";

/** The stages of a project, which depend on the kind of work. Choosing another kind shows its own list. */
export function Journey() {
  const t = useTranslations("home");
  const [code, setCode] = useState(tracks[0]!.code);
  const track = tracks.find((x) => x.code === code)!;
  return (
    <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-12">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="section-title">{t("journey-title")}</h2>
        <p className="mt-4 text-muted">{t("journey-lead")}</p>
        <fieldset className="mt-6"><legend className="mb-3 font-semibold">{t("journey-choose")}</legend><div className="flex flex-wrap gap-2">
          {tracks.map((x) => <label key={x.code} className="chip"><input type="radio" name="track" className="sr-only" checked={x.code === code} onChange={() => setCode(x.code)} />{x.name}</label>)}
        </div></fieldset>
        <p className="mt-6 text-muted">{t("journey-proof")}</p>
      </div>
      <div aria-live="polite">
        <p className="mb-4 text-[1.05rem]">{track.description}.</p>
        <ol key={code} className="grid gap-2">
          {track.stages.map((s, i) => (
            <li key={s.name} className={`relative flex items-center gap-4 overflow-clip rounded-md border bg-surface px-5 py-2.5 ${s.evidence ? "border-brass" : ""}`}>
              <span aria-hidden="true" className="stage-fill" style={{ width: `${((i + 1) / track.stages.length) * 100}%` }} />
              <span aria-hidden="true" className="relative w-6 text-end text-muted tabular-nums">{i + 1}</span>
              <span className="relative grow font-medium">{s.name}</span>
              {s.evidence && <span className="relative text-[.9rem] text-brass-text">{t("needs-evidence")}</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
