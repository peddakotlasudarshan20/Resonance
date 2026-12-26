package com.resonance.organisations;

/** Roles inside one organisation, lowest first. They say nothing about platform permissions. */
public enum OrgRole {
    MEMBER, MANAGER, ADMIN, OWNER;

    public boolean atLeast(OrgRole other) { return compareTo(other) >= 0; }

    /** Owners manage everyone, including other owners. Everyone else manages only roles below their own. */
    public boolean canManage(OrgRole other) { return this == OWNER || (atLeast(ADMIN) && compareTo(other) > 0); }

    /** Managers may bring in plain members; that is the one thing they can do to the member list. */
    public boolean canInvite(OrgRole other) { return canManage(other) || (this == MANAGER && other == MEMBER); }
}
