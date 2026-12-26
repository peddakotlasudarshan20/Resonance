import Link from "next/link";
import { useTranslations } from "next-intl";
import { Figure } from "@/components/figure";

export default function NotFound() {
  const t = useTranslations("ui");
  return <main className="midnight grid min-h-dvh place-items-center p-6 text-center"><div><Figure modes={[{ n: 1, m: 2 }]} className="mx-auto h-40 w-40 text-brass" stroke={1.4} /><h1 className="title mt-8">{t("lost")}</h1><p className="mt-3 text-muted">{t("lost-text")}</p><Link href="/" className="btn mt-6">{t("home")}</Link></div></main>;
}
