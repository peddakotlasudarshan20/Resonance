import type { Mode } from "./figure";

export type FieldKey = "physics" | "chemistry" | "mathematics" | "electronics" | "computer-science" | "biology" | "medicine" | "agriculture" | "environment" | "other";
export type Field = { slug: FieldKey; mode: Mode };

/** The same pairs the database holds (V2__reference_data.sql); a test keeps the two in step. */
export const FIELDS: readonly Field[] = [
  { slug: "physics", mode: { n: 2, m: 3 } },
  { slug: "chemistry", mode: { n: 1, m: 4 } },
  { slug: "mathematics", mode: { n: 3, m: 4 } },
  { slug: "electronics", mode: { n: 2, m: 5 } },
  { slug: "computer-science", mode: { n: 1, m: 5 } },
  { slug: "biology", mode: { n: 1, m: 3 } },
  { slug: "medicine", mode: { n: 3, m: 5 } },
  { slug: "agriculture", mode: { n: 1, m: 2 } },
  { slug: "environment", mode: { n: 2, m: 4 } },
  { slug: "other", mode: { n: 4, m: 5 } },
];

export const modeOf = (slug: FieldKey): Mode => FIELDS.find((f) => f.slug === slug)!.mode;

/** Members can add fields, which have a figure but no colour of their own. */
export const fieldColour = (slug: string): string => (FIELDS.some((f) => f.slug === slug) ? `var(--f-${slug})` : "var(--f-other)");
