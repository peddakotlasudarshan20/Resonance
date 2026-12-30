/** The scroll story, one for each shape the grains take after the opening one. */
export const CHAPTERS = [
  { title: "An idea finds its shape", text: "Pour sand on a plate, make it sound, and a figure appears. On Resonance every field of knowledge has its own note, so every field draws its own figure." },
  { title: "The missing half is a person", text: "Someone has the theory and no laboratory. Someone has the bench and no question. Blue is what a person can do, orange is what they are looking for. We bring the two together and say why." },
  { title: "Two people become a team", text: "Ask, talk in private, share files and tasks, and build a project that shows honestly how far it has come." },
  { title: "Distance stops mattering", text: "A student in Madanapalle, a field station in Nairobi, a laboratory in Berlin. Neither the network you were born into nor the name of your college decides who you work with." },
] as const;

export const STEPS = [
  { title: "Say what you can do and what you need", text: "Join with Google or your email. Choose your fields, your skills and the help you are looking for. Beginners are welcome: no degree and no publication needed.", screen: "profile", alt: "The profile page, with chosen skills in blue and a searchable list of every skill" },
  { title: "See who fits, and why", text: "People who can do what you need, or need what you can do, with the reason in plain words. You can also search everyone by name, field or exact skill.", screen: "people", alt: "Two suggested people, each with what they can do, what they look for and why they fit" },
  { title: "Ask, then work in private", text: "One clear message. If they accept, a workspace opens with chat, tasks, notes, files and voice notes. Nobody else can open it, and that includes our staff.", screen: "workspace", alt: "A private workspace with a conversation between two people" },
  { title: "Build a project and prove each step", text: "An idea, a simulation and an experiment are different things, and here they look different. A stage that claims a result needs a link to the evidence.", screen: "project", alt: "A project page with its stages, the current one marked, and an update linked to evidence" },
  { title: "Let the right people hear about it", text: "Discuss in communities, answer internships and open problems from checked companies, and choose whether industry hears when your work reaches a milestone.", screen: "feed", alt: "The home feed with a question, an internship and a project update" },
] as const;

export const WHO = [
  { who: "Students and beginners", gets: "Find a mentor, a lab or a teammate, and build a record of real work.", href: "/how-it-works" },
  { who: "Researchers and professors", gets: "Find partners and students who bring the skill your work is missing.", href: "/explore/researchers" },
  { who: "Developers and engineers", gets: "Offer your skills to research that needs software, cloud, hardware or data.", href: "/fields" },
  { who: "Companies and startups", gets: "Publish problems and internships, and hear about milestones that teams agreed to share.", href: "/companies" },
  { who: "Universities and colleges", gets: "Give departments one home, confirm your people and announce events.", href: "/universities" },
  { who: "Laboratories and foundations", gets: "Show what you can test or fund, and hear from people with a question.", href: "/opportunities" },
] as const;

export const MEETINGS = [
  { a: "agriculture", b: "electronics", text: "For example: a farmer's question about dry soil and someone who solders. Together, a moisture sensor that costs less than a meal." },
  { a: "physics", b: "computer-science", text: "For example: a model on paper and someone who can run it. Together, a simulation that shows which experiment is worth doing." },
  { a: "medicine", b: "electronics", text: "For example: a nurse who sees the problem every day and someone who builds circuits. Together, a monitor that a small clinic can afford." },
  { a: "chemistry", b: "computer-science", text: "For example: a chemist with a hundred candidates and someone who can compute. Together, a short list worth taking to the bench." },
  { a: "mathematics", b: "biology", text: "For example: years of cell counts and someone who thinks in equations. Together, a model of how a tissue repairs itself." },
  { a: "environment", b: "engineering", text: "For example: a river that floods and someone who designs structures. Together, a warning gauge the village can maintain." },
  { a: "business", b: "materials", text: "For example: a coating that works in the lab and someone who knows customers. Together, a first product." },
] as const;

export const COMPARE = {
  kinds: ["Career networks", "Journals and paper search", "Chat groups", "Resonance"],
  rows: [
    { need: "Finds people by what each is missing, and says why", has: [false, false, false, true] },
    { need: "Welcomes a first idea without a degree or a paper", has: ["part", false, true, true] },
    { need: "Private workspace with chat, tasks, notes and files", has: [false, false, "part", true] },
    { need: "Shows idea, simulation and experiment as different things", has: [false, "part", false, true] },
    { need: "Tells companies about a result, only if the team agrees", has: [false, false, false, true] },
    { need: "Peer-reviewed publishing", has: [false, true, false, false] },
    { need: "Job history and professional contacts", has: [true, false, false, "part"] },
  ] satisfies { need: string; has: (boolean | "part")[] }[],
};
