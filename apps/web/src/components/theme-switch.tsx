"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";

const CHOICES = ["light", "dark", "system", "mono"] as const;
type Choice = (typeof CHOICES)[number];
const listeners = new Set<() => void>();

function read(): Choice {
  const t = localStorage.getItem("theme");
  return CHOICES.includes(t as Choice) ? (t as Choice) : "light";
}
function apply(choice: Choice) {
  localStorage.setItem("theme", choice);
  document.documentElement.dataset.theme = choice !== "system" ? choice : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  const media = matchMedia("(prefers-color-scheme: dark)");
  const follow = () => read() === "system" && apply("system");
  listeners.add(cb);
  media.addEventListener("change", follow);
  return () => { listeners.delete(cb); media.removeEventListener("change", follow); };
}

export function ThemeSwitch() {
  const t = useTranslations("theme");
  const choice = useSyncExternalStore<Choice>(subscribe, read, () => "light");
  return (
    <fieldset>
      <legend className="field-label">{t("label")}</legend>
      <div className="flex flex-wrap gap-2">
        {CHOICES.map((c) => (
          <label key={c} className="chip">
            <input type="radio" name="theme" value={c} checked={choice === c} onChange={() => apply(c)} className="sr-only" />
            {t(c)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
