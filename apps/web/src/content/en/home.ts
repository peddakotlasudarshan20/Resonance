/** Who you are, who completes the work, and what the two of you could do. */
export const PAIRINGS = [
  { from: "Theoretical physicist", to: "Experimental physicist", result: "test a theoretical model" },
  { from: "Mathematician", to: "Physics researcher", result: "develop the equations a problem is waiting for" },
  { from: "Hardware developer", to: "Software developer", result: "build a complete system" },
  { from: "Electronics student", to: "Biomedical researcher", result: "develop medical electronics" },
  { from: "Chemist", to: "Computational researcher", result: "study chemical models by computation" },
  { from: "Entrepreneur", to: "Product developer", result: "turn research into a product" },
] as const;

export const STEPS = [
  { title: "Say what you can do, and what you need", text: "A field, a few skills and the help you are missing. Beginners are welcome: no degree, no publication." },
  { title: "See who completes you", text: "Resonance finds people who offer what you need or need what you offer, and tells you why in plain words." },
  { title: "Ask, and work in private", text: "Send a request with one clear purpose. If they accept, a private workspace opens for the two of you. Nobody else can read it, our staff included." },
  { title: "Show the work for what it is", text: "Open a project, build a team and record each step. An idea, a simulation and an experiment are never shown as the same thing." },
] as const;

export const MATCH = {
  a: { name: "Ananya", line: "Theoretical physicist, final year", offers: ["Mathematical modelling", "Optics"], needs: ["Experimental design", "Laboratory techniques"] },
  b: { name: "Joseph", line: "Laboratory instructor", offers: ["Experimental design", "Laboratory techniques"], needs: ["Mathematical modelling"] },
  reason: ["Each has what the other needs.", "Ananya needs experimental design and laboratory techniques, and Joseph offers both. Joseph needs a model, and Ananya builds them."],
} as const;
