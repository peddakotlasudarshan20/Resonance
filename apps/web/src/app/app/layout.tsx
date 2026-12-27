import type { ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import { Shell } from "@/components/shell";
import { SessionProvider } from "@/lib/session";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <SessionProvider><LocalTime><Shell>{children}</Shell></LocalTime></SessionProvider>;
}
