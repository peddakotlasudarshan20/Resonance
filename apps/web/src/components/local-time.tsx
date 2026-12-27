"use client";

import { NextIntlClientProvider, useLocale } from "next-intl";
import type { ReactNode } from "react";

/**
 * Times in the reader's own time zone. Public pages are built ahead of time and stay on UTC, so use this only
 * around what appears after signing in, which is never part of the page the server sends.
 */
export function LocalTime({ children }: { children: ReactNode }) {
  return <NextIntlClientProvider locale={useLocale()} timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}>{children}</NextIntlClientProvider>;
}
