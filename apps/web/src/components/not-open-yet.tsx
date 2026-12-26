import Link from "next/link";
import { useTranslations } from "next-intl";
import { PageHead } from "./prose-page";

export function NotOpenYet({ kind }: { kind: "projects" | "communities" | "opportunities" }) {
  const t = useTranslations("soon");
  return (
    <>
      <PageHead title={t(`${kind}-title`)} intro={t(`${kind}-intro`)} />
      <div className="wrap py-14">
        <div className="notice notice-brass prose-width"><p className="font-semibold">{t("status")}</p><p>{t(`${kind}-status`)}</p></div>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/join" className="btn btn-primary">{t("join")}</Link><Link href="/explore/researchers" className="btn">{t("people")}</Link></div>
      </div>
    </>
  );
}
