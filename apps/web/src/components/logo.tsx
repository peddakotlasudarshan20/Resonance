import wordmark from "./wordmark.json";

/** A half period of a sine wave and its mirror: one crest of a standing wave. */
export const CRESTS = {
  left: "M3 50C13.6 20 21.7 20 32 50C21.7 80 13.6 80 3 50Z",
  centre: "M31.5 50C45 -12 55 -12 68.5 50C55 112 45 112 31.5 50ZM41 50a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z",
  right: "M68 50C78.3 20 86.4 20 97 50C86.4 80 78.3 80 68 50Z",
};

export function LogoMark({ className = "h-8 w-8", loading = false }: { className?: string; loading?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className}${loading ? " logo-loading" : ""}`} fill="currentColor" aria-hidden="true">
      <path d={CRESTS.left} />
      <path fillRule="evenodd" d={CRESTS.centre} />
      <path d={CRESTS.right} />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="h-8 w-8 text-brass-text sm:h-9 sm:w-9" />
      <svg viewBox={`0 ${-wordmark.cap - 60} ${wordmark.w} ${wordmark.cap + 120}`} className="h-[1.05rem] w-auto sm:h-[1.2rem]" fill="currentColor" role="img" aria-label="Resonance">
        <path d={wordmark.d} />
      </svg>
    </span>
  );
}
