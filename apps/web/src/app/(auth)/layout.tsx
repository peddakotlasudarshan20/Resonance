import Link from "next/link";
import type { ReactNode } from "react";
import { PlateStage } from "@/components/three/plate";
import { Logo } from "@/components/logo";
import { SessionProvider } from "@/lib/session";

const MODES = [{ n: 2, m: 5 }, { n: 3, m: 5 }];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="midnight aurora relative isolate min-h-dvh overflow-hidden">
      <div aria-hidden="true" className="drift" />
      <PlateStage modes={MODES} className="!absolute top-1/2 left-[29%] hidden aspect-square w-[min(52rem,60vw)] -translate-x-1/2 -translate-y-1/2 lg:block" />
      <div className="relative mx-auto flex min-h-dvh max-w-[82.5rem] flex-col px-4 pb-10 sm:px-8">
        <Link href="/" className="inline-flex min-h-20 items-center self-start"><Logo /></Link>
        <main className="panel my-auto w-full max-w-[31rem] self-center p-6 sm:p-9 lg:mr-4 lg:self-end"><SessionProvider>{children}</SessionProvider></main>
      </div>
    </div>
  );
}
