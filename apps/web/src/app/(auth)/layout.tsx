import Link from "next/link";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/logo";
import { SessionProvider } from "@/lib/session";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("home");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,38rem)]">
      <div className="relative hidden border-r bg-raised lg:flex lg:flex-col lg:justify-center lg:px-16">
        <Link href="/" className="absolute top-8 left-10 z-10"><Logo /></Link>
        <p className="title max-w-[20ch] font-serif font-semibold">{t("headline")}</p>
        <p className="mt-5 max-w-[44ch] text-[1.1rem] text-muted">{t("lead")}</p>
      </div>
      <div>
        <div className="midnight px-5 py-3 lg:hidden"><Link href="/" className="inline-flex min-h-11 items-center"><Logo /></Link></div>
        <main className="mx-auto max-w-[33rem] px-5 py-10 lg:px-8 lg:py-16"><SessionProvider>{children}</SessionProvider></main>
      </div>
    </div>
  );
}
