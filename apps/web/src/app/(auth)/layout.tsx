import Link from "next/link";
import type { ReactNode } from "react";
import { PlateStage } from "@/components/three/plate";
import { Logo } from "@/components/logo";
import { SessionProvider } from "@/lib/session";

const MODES = [{ n: 2, m: 5 }, { n: 3, m: 5 }];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,38rem)]">
      <div className="midnight aurora relative hidden overflow-hidden lg:block">
        <Link href="/" className="absolute top-8 left-10 z-10"><Logo /></Link>
        <div aria-hidden="true" className="drift" />
        <div className="absolute inset-0 grid place-items-center"><PlateStage modes={MODES} className="aspect-square w-[88%]" /></div>
      </div>
      <div>
        <div className="midnight px-5 py-3 lg:hidden"><Link href="/" className="inline-flex min-h-11 items-center"><Logo /></Link></div>
        <main className="mx-auto max-w-[33rem] px-5 py-10 lg:px-8 lg:py-16"><SessionProvider>{children}</SessionProvider></main>
      </div>
    </div>
  );
}
