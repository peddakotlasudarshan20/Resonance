"use client";

import { useEffect } from "react";
import { wake } from "@/lib/api/client";

/** Lets the server get ready while a visitor is still reading. */
export function Wake() {
  useEffect(wake, []);
  return null;
}
