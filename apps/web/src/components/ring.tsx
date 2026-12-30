const AT = [-90, 30, 150], R = 78, NODE = 27;
const point = (deg: number, r = R) => [130 + r * Math.cos((deg * Math.PI) / 180), 118 + r * Math.sin((deg * Math.PI) / 180)] as const;
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

/** The ring itself. Each arc is one person's gift to the next: dashed while it is only possible, solid once they said yes. */
export function Ring({ seats, closed = false, className = "" }: { seats: { name: string; joined: boolean }[]; closed?: boolean; className?: string }) {
  const gap = 24;
  return (
    <svg viewBox="0 0 260 236" className={`ring-figure ${closed ? "ring-closed" : ""} ${className}`} aria-hidden="true">
      {seats.map((s, i) => {
        const [x1, y1] = point(AT[i]! + gap), [x2, y2] = point(AT[i]! + 120 - gap - 8);
        const tip = AT[i]! + 120 - gap - 5, [tx, ty] = point(tip + 3);
        return (
          <g key={i} className={s.joined || closed ? "text-primary" : "text-edge"}>
            <path d={`M${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}`} fill="none" stroke="currentColor" strokeWidth={s.joined || closed ? 5 : 2.5} strokeDasharray={s.joined || closed ? undefined : "5 7"} strokeLinecap="round" className={s.joined || closed ? "ring-arc" : ""} pathLength={s.joined || closed ? 1 : undefined} />
            <path d="M-8 -7L3 0L-8 7" fill="none" stroke="currentColor" strokeWidth={s.joined || closed ? 5 : 2.5} strokeLinecap="round" strokeLinejoin="round" transform={`translate(${tx} ${ty}) rotate(${tip + 93})`} />
          </g>
        );
      })}
      {seats.map((s, i) => {
        const [x, y] = point(AT[i]!);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={NODE} strokeWidth="2.5" className={s.joined || closed ? "fill-primary stroke-primary" : "fill-surface stroke-edge"} strokeDasharray={s.joined || closed ? undefined : "4 4"} />
            <text x={x} y={y + 7} textAnchor="middle" className={`text-[19px] font-semibold ${s.joined || closed ? "fill-on-primary" : "fill-ink"}`}>{initials(s.name)}</text>
          </g>
        );
      })}
    </svg>
  );
}
