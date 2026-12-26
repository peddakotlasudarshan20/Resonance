import type { Mode } from "./figure";

export type FieldKey = "physics" | "chemistry" | "mathematics" | "electronics" | "computer-science" | "biology" | "medicine" | "agriculture" | "environment" | "engineering" | "materials" | "business" | "social-sciences" | "education" | "arts-design" | "law-policy" | "other";
export type Field = { slug: FieldKey; mode: Mode };

/** The same pairs the database holds (V6__full_catalogue.sql); a test keeps the two in step. */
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
  { slug: "engineering", mode: { n: 1, m: 6 } },
  { slug: "materials", mode: { n: 2, m: 6 } },
  { slug: "business", mode: { n: 3, m: 6 } },
  { slug: "social-sciences", mode: { n: 4, m: 6 } },
  { slug: "education", mode: { n: 5, m: 6 } },
  { slug: "arts-design", mode: { n: 1, m: 7 } },
  { slug: "law-policy", mode: { n: 2, m: 7 } },
  { slug: "other", mode: { n: 4, m: 5 } },
];

export const modeOf = (slug: FieldKey): Mode => FIELDS.find((f) => f.slug === slug)!.mode;

/** Members can add fields, which have a figure but no colour of their own. */
export const fieldColour = (slug: string): string => (FIELDS.some((f) => f.slug === slug) ? `var(--f-${slug})` : "var(--f-other)");
