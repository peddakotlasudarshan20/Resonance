import Link from "next/link";
import { useTranslations } from "next-intl";
import { InstallApp } from "./install-app";
import { Logo } from "./logo";
import { ThemeSwitch } from "./theme-switch";

const GROUPS = {
  platform: ["/about", "/how-it-works", "/fields", "/explore/researchers", "/communities", "/opportunities", "/companies", "/universities"],
  trust: ["/help", "/privacy", "/terms", "/guidelines", "/copyright", "/research-integrity", "/security"],
} as const;

export function ContactLines() {
  const t = useTranslations("footer");
  return (
    <ul className="grid gap-1">
      <li>{t("mail")} <a className="link inline-flex min-h-11 items-center break-all" href="mailto:resonanceinnovation11@gmail.com">resonanceinnovation11@gmail.com</a></li>
      <li>{t("phone")} <a className="link inline-flex min-h-11 items-center" href="tel:+917675869093">+91 7675869093</a></li>
    </ul>
  );
}

export function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="border-t bg-raised">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[26ch] text-muted">{t("tagline")}</p>
          <div className="mt-6"><ContactLines /></div>
        </div>
        {Object.entries(GROUPS).map(([group, links]) => (
          <nav key={group} aria-label={t(group)}>
            <h2 className="mb-2 text-[1.1rem]">{t(group)}</h2>
            <ul>
              {links.map((href) => <li key={href}><Link href={href} className="flex min-h-11 items-center text-muted hover:text-ink hover:underline">{t(href.slice(1).replace("/", "-"))}</Link></li>)}
              {group === "trust" && <li><a href="mailto:resonanceinnovation11@gmail.com?subject=Problem%20on%20Resonance" className="flex min-h-11 items-center text-muted hover:text-ink hover:underline">{t("report")}</a></li>}
            </ul>
          </nav>
        ))}
        <div className="grid content-start gap-6">
          <ThemeSwitch />
          <InstallApp />
          <div><p className="field-label">{t("language")}</p><p className="text-muted">{t("language-now")}</p></div>
        </div>
      </div>
      <div className="wrap border-t py-6 text-muted">© 2027 Resonance. {t("rights")}</div>
    </footer>
  );
}
