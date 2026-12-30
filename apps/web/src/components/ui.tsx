"use client";

import { useTranslations } from "next-intl";
import { Dialog as Radix } from "radix-ui";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import type { ApiError } from "@/lib/api/client";
import { LogoMark } from "./logo";

export function Loading({ label }: { label?: string }) {
  const t = useTranslations("ui");
  return <div role="status" className="grid place-items-center gap-3 py-16 text-muted"><LogoMark loading className="h-11 w-11 text-primary" /><span>{label ?? t("loading")}</span></div>;
}

export function Problem({ error, retry }: { error: unknown; retry?: () => void }) {
  const t = useTranslations("ui");
  if (!error) return null;
  if ((error as ApiError).code === "OFFLINE" && retry) return <Waking retry={retry} message={(error as ApiError).message} />;
  return (
    <div role="alert" className="notice notice-danger">
      <p>{(error as ApiError).message}</p>
      {retry && <button type="button" className="btn mt-3" onClick={retry}>{t("retry")}</button>}
    </div>
  );
}

/** The server sleeps when nobody is here and needs about a minute to start. The page keeps trying, so nobody has to. */
export function Waking({ retry, message }: { retry: () => void; message?: string }) {
  const t = useTranslations("ui");
  const [tries, setTries] = useState(0);
  const again = useRef(retry);
  useEffect(() => { again.current = retry; });
  useEffect(() => {
    const timer = setInterval(() => { setTries((n) => n + 1); again.current(); }, 7000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" className="panel flex flex-wrap items-center gap-x-5 gap-y-3">
      <LogoMark loading className="h-10 w-10 shrink-0 text-primary" />
      <div className="min-w-0 grow basis-60"><p className="font-semibold">{tries > 25 ? t("still-asleep") : t("waking")}</p><p className="mt-0.5 text-muted">{tries > 25 ? message ?? t("still-asleep-text") : t("waking-text")}</p></div>
      {tries > 25 && <button type="button" className="btn" onClick={retry}>{t("retry")}</button>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="rounded-lg bg-raised p-6"><p className="font-semibold">{title}</p>{children && <div className="mt-1 text-muted">{children}</div>}</div>;
}

type FieldProps = { label: string; hint?: string; error?: string; children?: never };

export function TextField({ label, hint, error, type, ...rest }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  const t = useTranslations("ui");
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <label id={`${id}l`} htmlFor={id} className="field-label">{label}</label>
      {hint && <p id={`${id}h`} className="hint mb-1.5">{hint}</p>}
      <div className="relative">
        <input id={id} type={secret && shown ? "text" : type} className={`input ${secret ? "pe-13!" : ""}`} aria-invalid={!!error} aria-describedby={[hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined}
          {...(secret && { autoCapitalize: "none", autoCorrect: "off", spellCheck: false })} {...rest} />
        {secret && (
          <button type="button" aria-controls={id} aria-describedby={`${id}l`} className="absolute inset-y-0 end-0.5 grid w-11 cursor-pointer place-items-center rounded-full text-muted hover:text-ink" onClick={() => setShown(!shown)}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12c2.500-4.700 5.900-7 10-7s7.500 2.300 10 7c-2.500 4.700-5.900 7-10 7S4.500 16.700 2 12z" /><circle cx="12" cy="12" r="3" />{shown && <path d="M4 4l16 16" />}
            </svg>
            <span className="sr-only">{shown ? t("hide") : t("show")}</span>
          </button>
        )}
      </div>
      {error && <p id={`${id}e`} className="mt-1 text-danger">{error}</p>}
    </div>
  );
}

export function TextArea({ label, hint, error, ...rest }: FieldProps & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {hint && <p id={`${id}h`} className="hint mb-1.5">{hint}</p>}
      <textarea id={id} className="input" aria-invalid={!!error} aria-describedby={[hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined} {...rest} />
      {error && <p id={`${id}e`} className="mt-1 text-danger">{error}</p>}
    </div>
  );
}

export function SelectField({ label, hint, error, options, ...rest }: Omit<FieldProps, "children"> & Omit<ComponentProps<"select">, "children"> & { options: readonly (readonly [value: string, label: string, group?: string])[] }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {hint && <p id={`${id}h`} className="hint mb-1.5">{hint}</p>}
      <select id={id} className="input" aria-invalid={!!error} aria-describedby={[hint && `${id}h`, error && `${id}e`].filter(Boolean).join(" ") || undefined} {...rest}>
        {options.filter(([, , g]) => !g).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        {[...new Set(options.flatMap(([, , g]) => g ?? []))].map((g) => <optgroup key={g} label={g}>{options.filter((o) => o[2] === g).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</optgroup>)}
      </select>
      {error && <p id={`${id}e`} className="mt-1 text-danger">{error}</p>}
    </div>
  );
}

export function Check({ label, hint, ...rest }: { label: ReactNode; hint?: string } & Omit<ComponentProps<"input">, "type">) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--primary)]" {...rest} />
      <span>{label}{hint && <span className="hint block">{hint}</span>}</span>
    </label>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useTranslations("ui");
  return (
    <Radix.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Radix.Content aria-describedby={undefined} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-h-[92dvh] max-w-lg overflow-auto rounded-lg border bg-surface p-5 sm:p-6 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2">
          <div className="mb-4 flex items-start justify-between gap-4">
            <Radix.Title className="text-[1.4rem]">{title}</Radix.Title>
            <Radix.Close className="btn btn-quiet -mt-2 -mr-3">{t("close")}</Radix.Close>
          </div>
          {children}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

/** Asks for a written reason before doing something that affects another person. */
export function AskReason({ open, title, label, action, danger, onClose, onSubmit }: {
  open: boolean; title: string; label: string; action: string; danger?: boolean; onClose: () => void; onSubmit: (reason: string) => Promise<unknown>;
}) {
  const [reason, setReason] = useState("");
  const { busy, error, run } = useAction();
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await onSubmit(reason); setReason(""); onClose(); }); }}>
        <TextArea label={label} required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
        <Problem error={error} />
        <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} disabled={busy || !reason.trim()}>{action}</button>
      </form>
    </Modal>
  );
}

/** Runs one thing at a time and keeps what went wrong. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const run = async (work: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await work();
      return true;
    } catch (e) {
      setError(e as ApiError);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}

export function Pager({ page, hasMore, onPage }: { page: number; hasMore: boolean; onPage: (p: number) => void }) {
  const t = useTranslations("ui");
  if (page === 0 && !hasMore) return null;
  return (
    <nav aria-label={t("pages")} className="mt-6 flex gap-3">
      <button type="button" className="btn" disabled={page === 0} onClick={() => onPage(page - 1)}>{t("previous")}</button>
      <button type="button" className="btn" disabled={!hasMore} onClick={() => onPage(page + 1)}>{t("next")}</button>
    </nav>
  );
}
