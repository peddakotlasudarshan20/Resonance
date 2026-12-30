"use client";

import { useEffect } from "react";
import { wake } from "@/lib/api/client";

/** Lets the server get ready while a visitor is still reading. */
export function Wake() {
  useEffect(() => {
    // Supabase sends people to the front page when it does not know the address they came from. Finish signing them in.
    if (/[#&](access_token|error)=/.test(location.hash)) location.replace(`/join${location.hash}`);
    else wake();
  }, []);
  return null;
}
