"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { nextStep, useSession } from "@/lib/session";
import { Loading, Problem } from "./ui";

/** Sends people to the step they still have to finish. The API makes the real decision on every request. */
export function Gate({ children }: { children: ReactNode }) {
  const { user, me, error, refresh } = useSession();
  const router = useRouter();
  const path = usePathname();
  const step = me && nextStep(me);
  useEffect(() => {
    const next = `?next=${encodeURIComponent(path)}`;
    if (user === null) router.replace(`/sign-in${next}`);
    else if (step) router.replace(step + (step === "/suspended" ? "" : next));
  }, [user, step, path, router]);
  if (error && user) return <div className="wrap py-16"><Problem error={error} retry={() => void refresh()} /></div>;
  if (!user || !me || step) return <Loading />;
  return children;
}
