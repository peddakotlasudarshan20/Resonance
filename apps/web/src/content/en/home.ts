export const STEPS = [
  { title: "Say what you can do and what you need", text: "Join with Google or your email. Choose your fields, your skills and the help you are looking for. Beginners are welcome: no degree and no publication needed." },
  { title: "See who fits, and why", text: "Your home page lists people who can do what you need, or need what you can do, and says why in plain words. You can also search everyone by name, field or skill." },
  { title: "Ask them to work with you", text: "Write one clear message about what you would like to do together. They accept or decline. Nothing opens until they say yes." },
  { title: "Talk in a private workspace", text: "Once they accept, a chat opens for the two of you. Nobody else can read it, and that includes our staff." },
  { title: "Build a project and show how far it is", text: "Start a project, add your team and move it through its stages. Stages that claim a result need a link to the evidence." },
] as const;

/** An example pair, named as an example where it is shown. */
export const MATCH = {
  a: { name: "Ananya", line: "Theoretical physicist", offers: ["Mathematical modelling"], needs: ["Laboratory techniques"] },
  b: { name: "Joseph", line: "Laboratory instructor", offers: ["Laboratory techniques"], needs: ["Mathematical modelling"] },
} as const;

export const WHO = [
  { who: "Students and beginners", gets: "Find a mentor, a lab or a teammate, and build a record of real work." },
  { who: "Researchers and professors", gets: "Find partners and students who bring the skill your work is missing." },
  { who: "Developers and engineers", gets: "Offer your skills to research that needs software, cloud, hardware or data." },
  { who: "Companies and startups", gets: "Open an official page, invite your team and search for people by exact skill." },
  { who: "Universities and colleges", gets: "Give departments one home and confirm who your people are." },
  { who: "Laboratories and foundations", gets: "Show what you can test or fund, and hear from people with a question." },
] as const;
