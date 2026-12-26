/** Mirrors OrgRole.java so the screen offers only what will work. The API decides. */
export const ROLES = ["MEMBER", "MANAGER", "ADMIN", "OWNER"] as const;
export type OrgRole = (typeof ROLES)[number];

export const atLeast = (role: OrgRole, other: OrgRole) => ROLES.indexOf(role) >= ROLES.indexOf(other);
export const canManage = (role: OrgRole, other: OrgRole) => role === "OWNER" || (atLeast(role, "ADMIN") && !atLeast(other, role));
export const canInvite = (role: OrgRole, other: OrgRole) => canManage(role, other) || (role === "MANAGER" && other === "MEMBER");
