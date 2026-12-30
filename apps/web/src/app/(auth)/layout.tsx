import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { STEPS } from "@/content/en/home";
import { SessionProvider } from "@/lib/session";

/** The form first, for everyone. Wide screens also have room to say what happens after it. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations("auth");
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.1fr_1fr]">
      <div className="flex min-h-dvh flex-col px-4 pb-10 sm:px-8">
        <Link href="/" className="inline-flex min-h-20 items-center self-start"><Logo /></Link>
        <main className="mx-auto my-auto w-full max-w-[27rem] py-6"><SessionProvider>{children}</SessionProvider></main>
      </div>
      <aside className="night lamp hidden content-center p-12 lg:grid xl:p-16">
        <h2 className="section-title max-w-[14ch]">{t("next-title")}</h2>
        <ol className="mt-7 max-w-[30rem]">
          {STEPS.slice(0, 3).map((s, i) => <li key={s.title} className="flex gap-4 border-t py-3"><span aria-hidden="true" className="w-5 font-bold tabular-nums">{i + 1}</span><span>{s.title}</span></li>)}
        </ol>
        <div className="screen glimpse mt-8 max-w-[40rem]"><Image src="/screens/feed.webp" width={1280} height={800} alt={STEPS[4].alt} sizes="600px" className="h-auto w-full" /></div>
      </aside>
    </div>
  );
}
