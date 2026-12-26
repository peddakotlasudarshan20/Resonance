"use client";

import { browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useTranslations } from "next-intl";
import { auth } from "@/lib/firebase";

export function GoogleButton({ disabled, run, after }: { disabled?: boolean; run: (work: () => Promise<unknown>) => void; after?: () => Promise<unknown> }) {
  const t = useTranslations("auth");
  return (
    <button type="button" className="btn w-full" disabled={disabled} onClick={() => run(async () => { await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver); await after?.(); })}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.300 5.300 0 0 1-2.300 3.500v2.900h3.700c2.200-2 3.400-5 3.400-8.500z" /><path fill="#34A853" d="M12 23.500c3.100 0 5.700-1 7.600-2.800l-3.700-2.900c-1 .7-2.300 1.100-3.900 1.100-3 0-5.500-2-6.400-4.700H1.800v3A11.500 11.500 0 0 0 12 23.500z" /><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400z" /><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100z" /></svg>
      {t("google")}
    </button>
  );
}
