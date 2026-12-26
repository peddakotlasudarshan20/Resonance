import type { Me, Schemas } from "./api/client";

export type ProfileInput = Schemas["ProfileInput"];

/** The profile as the API expects it back. Saving replaces the whole profile, so every part must be present. */
export function toInput(me: Me): ProfileInput {
  const p = me.profile!;
  return {
    displayName: p.displayName, headline: p.headline,
    bio: p.about?.bio ?? "", curiosity: p.about?.curiosity ?? "",
    helpNeeded: p.skills?.helpNeeded ?? "", learningGoals: p.goals?.learningGoals ?? "",
    education: p.background?.education ?? "", affiliation: p.background?.affiliation ?? "", experience: p.background?.experience ?? "",
    country: p.location?.country ?? undefined, availability: p.availability?.hours ?? undefined, openToMentoring: p.availability?.openToMentoring ?? false,
    discoverable: me.settings!.discoverable ?? true, visibility: me.settings!.visibility,
    identities: p.identities.map((i) => i.code!), languages: p.location?.languages ?? [],
    fieldIds: p.fields.map((f) => f.id!), subtopicIds: p.subtopics.map((s) => s.id!),
    skillIds: p.skills?.offers.map((s) => s.id!) ?? [], neededSkillIds: p.skills?.needs.map((s) => s.id!) ?? [],
    sections: me.settings!.sections as ProfileInput["sections"],
  };
}
