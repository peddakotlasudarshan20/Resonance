import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import catalogue from "../content/en/topics.json";
import en from "../../messages/en.json";
import { isAdult } from "./age";
import { toCsv } from "./csv";
import { FIELDS } from "./fields";
import { combined, displacement, figurePath } from "./figure";
import { atLeast, canInvite, canManage, ROLES } from "./org-roles";
import { safeNext } from "./next-path";

describe("figures", () => {
  it("traces only places where the plate stands still", () => {
    for (const modes of [[FIELDS[0]!.mode], [FIELDS[3]!.mode, FIELDS[6]!.mode]]) {
      const points = [...figurePath(modes, 90).matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(([, x, y]) => [Number(x) / 50 - 1, Number(y) / 50 - 1] as const);
      expect(points.length).toBeGreaterThan(100);
      for (const [x, y] of points) expect(Math.abs(combined(modes, x, y))).toBeLessThan(0.12);
    }
  });
  it("is still on both diagonals of every single mode", () => {
    for (const { mode } of FIELDS) for (const x of [0.13, 0.5, 0.9]) { expect(displacement(mode, x, x)).toBeCloseTo(0); expect(displacement(mode, x, -x)).toBeCloseTo(0); }
  });
  it("uses the same numbers as the database", () => {
    const sql = readFileSync(new URL("../../../../services/api/src/main/resources/db/migration/V6__full_catalogue.sql", import.meta.url), "utf8");
    for (const { slug, mode } of FIELDS) expect(sql).toMatch(new RegExp(`\\('${slug}', '[^']+', ${mode.n}, ${mode.m}\\)`));
  });
});

it("offers the same topics and skills as the database", () => {
  const sql = readFileSync(new URL("../../../../services/api/src/main/resources/db/migration/V6__full_catalogue.sql", import.meta.url), "utf8");
  const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
  for (const f of catalogue.fields) for (const topic of f.topics) expect(sql).toContain(`(${q(f.name)}, ${q(topic)})`);
  for (const g of catalogue.skills) for (const skill of g.skills) expect(sql).toContain(`(${q(g.group)}, ${q(skill)})`);
  expect(catalogue.fields.map((f) => f.slug)).toEqual(expect.arrayContaining(FIELDS.map((f) => f.slug)));
});

describe("age", () => {
  const today = new Date("2027-03-01T10:00:00Z");
  it("opens on the 18th birthday, not before", () => {
    expect(isAdult("2009-03-01", today)).toBe(true);
    expect(isAdult("2009-03-02", today)).toBe(false);
    expect(isAdult("2008-02-29", today)).toBe(true);
    expect(isAdult("", today)).toBe(false);
  });
});

it("goes only to paths on this site after signing in", () => {
  for (const bad of [null, "", "//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)"]) expect(safeNext(bad)).toBe("/app");
  expect(safeNext("/app/profile?x=1")).toBe("/app/profile?x=1");
});

it("offers the organisation actions the API allows", () => {
  expect(canManage("ADMIN", "ADMIN")).toBe(false);
  expect(canManage("OWNER", "OWNER")).toBe(true);
  expect(canManage("MANAGER", "MEMBER")).toBe(false);
  expect(ROLES.filter((r) => canInvite("MANAGER", r))).toEqual(["MEMBER"]);
  expect(atLeast("MEMBER", "MANAGER")).toBe(false);
});

it("writes CSV that a spreadsheet will not run", () => {
  expect(toCsv([["=HYPERLINK(1)", 'say "hi"', 3]])).toBe(`\ufeff"'=HYPERLINK(1)","say ""hi""","3"`);
});

it("keeps the words plain", () => {
  const all = JSON.stringify(en);
  expect(all).not.toMatch(/unlock|seamless|supercharge|end-to-end/i);
});
