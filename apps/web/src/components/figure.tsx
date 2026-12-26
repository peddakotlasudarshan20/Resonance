import { figurePath, type Mode } from "@/lib/figure";

type Props = { modes: readonly Mode[]; className?: string; stroke?: number; title?: string; colour?: string };

export function Figure({ modes, className = "h-12 w-12", stroke = 2.2, title, colour = "currentColor" }: Props) {
  return (
    <svg viewBox="-1 -1 102 102" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d={figurePath(modes)} fill="none" stroke={colour} strokeWidth={stroke} strokeLinecap="round" />
    </svg>
  );
}

/** The still plate: shown before the 3D arrives, and instead of it on weak devices or with reduced motion. */
export function StillPlate({ modes, className = "", settle = 1 }: { modes: readonly Mode[]; className?: string; settle?: number }) {
  return (
    <svg viewBox="-6 -6 112 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2d6353" /><stop offset=".45" stopColor="#12362c" /><stop offset="1" stopColor="#1f4d40" />
        </linearGradient>
      </defs>
      <rect x="-4" y="-4" width="108" height="108" rx="2" fill="url(#steel)" stroke="var(--silver)" strokeOpacity=".5" strokeWidth=".6" />
      {/* A dotted line reads as grains, at the cost of one path. */}
      <path d={figurePath(modes)} fill="none" stroke="var(--brass)" strokeWidth={0.9 + (1 - settle) * 5} strokeOpacity={0.35 + settle * 0.65} strokeLinecap="round" strokeDasharray="0 1.15" />
    </svg>
  );
}
