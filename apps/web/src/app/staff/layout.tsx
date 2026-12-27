import type { ReactNode } from "react";
import { LocalTime } from "@/components/local-time";
import { StaffShell } from "@/components/staff/shell";
import { SessionProvider } from "@/lib/session";

export default function StaffLayout({ children }: { children: ReactNode }) {
  return <SessionProvider><LocalTime><StaffShell>{children}</StaffShell></LocalTime></SessionProvider>;
}
