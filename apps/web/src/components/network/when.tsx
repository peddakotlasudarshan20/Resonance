"use client";

import { useFormatter, useNow } from "next-intl";

/** "3 hours ago" for today, a date for anything older, and the exact time for whoever points at it. */
export function When({ at }: { at: string }) {
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const date = new Date(at);
  return <time dateTime={at} title={format.dateTime(date, { dateStyle: "full", timeStyle: "short" })}>{now.getTime() - date.getTime() < 6 * 86_400_000 ? format.relativeTime(date, now) : format.dateTime(date, { dateStyle: "medium" })}</time>;
}
