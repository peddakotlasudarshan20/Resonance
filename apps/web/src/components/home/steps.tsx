import Image from "next/image";
import { STEPS } from "@/content/en/home";

/** How the whole thing works, each step beside the real screen it happens on. */
export function Steps() {
  return (
    <ol className="grid gap-16 lg:gap-28">
      {STEPS.map((s, i) => (
        <li key={s.title} className="grid items-center gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.55fr]">
          <div className={i % 2 ? "lg:order-2" : ""}>
            <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full bg-primary text-[1.15rem] font-semibold text-on-primary">{i + 1}</span>
            <h3 className="mt-4 text-[1.7rem]">{s.title}</h3>
            <p className="mt-3 max-w-[44ch] text-muted">{s.text}</p>
          </div>
          <div className={`screen ${i % 2 ? "lean-l" : "lean-r"}`}><Image src={`/screens/${s.screen}.webp`} width={1280} height={800} alt={s.alt} sizes="(min-width: 1024px) 700px, 100vw" className="h-auto w-full" /></div>
        </li>
      ))}
    </ol>
  );
}
