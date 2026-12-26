import type { Mode } from "@/lib/figure";

export const SITUATIONS = [
  { who: "A second-year physics student", has: "has worked out why a sensor drifts with heat", needs: "and has no lab to test it in." },
  { who: "A lab technician", has: "can measure almost anything", needs: "and wants a question worth measuring." },
  { who: "A doctor in a district hospital", has: "knows exactly which device is missing", needs: "and has never met an electronics engineer." },
  { who: "A small manufacturer", has: "has a problem it cannot solve", needs: "and no way to find the student who already has." },
];

export const STORY = [
  { step: "Discover", text: "Kavya studies agriculture. She thinks a two-rupee copper strip could replace a costly soil moisture probe. She writes the idea down and says what she is missing: someone who can design the circuit." },
  { step: "Connect", text: "Resonance shows her Imran, who lists PCB design and wants to work on something outdoors. It says why he fits. She sends him a request with one clear purpose, and he accepts." },
  { step: "Collaborate", text: "A private workspace opens for the two of them, with chat, files and a shared task list. Nobody else can see it." },
  { step: "Develop", text: "Imran simulates the circuit. The project moves to the simulation stage, and the result is labelled simulated, not proven." },
  { step: "Validate", text: "They bury twelve strips in a field and record three weeks of data. A soil scientist outside the team reviews the method and says what she checked." },
  { step: "Innovate", text: "With both owners' agreement, a sensor company is told the project has reached experimental results. It sees only what they chose to share, and asks to talk." },
];

export const MATCH = {
  a: { name: "Ananya", line: "Theoretical physicist, final year", offers: ["Mathematical modelling", "Optics"], needs: ["Experimental design", "Laboratory techniques"], wants: "to see one prediction tested" },
  b: { name: "Joseph", line: "Laboratory instructor", offers: ["Experimental design", "Laboratory techniques"], needs: ["Mathematical modelling"], wants: "to publish a first paper" },
  reasons: [
    ["Each has what the other needs", "Ananya needs experimental design and laboratory techniques, and Joseph offers both. Joseph needs a model, and Ananya builds them."],
    ["The work fits", "Joseph has an optical bench. Ananya's project lists one as missing."],
    ["The fields are close", "Both chose optics as a subtopic."],
    ["The hours fit", "Both have half a day a week, and both speak English."],
  ],
};

export const JOURNEY_MODES: readonly Mode[] = [{ n: 1, m: 4 }];
export const JOURNEY = [
  { title: "An idea", label: "Initial idea", settle: 0, twin: false, text: "Loose grains on a still plate. Anything is possible and nothing is known. This is where a beginner starts, and it is a real stage with a real place on Resonance." },
  { title: "A theory", label: "Theoretical", settle: 0.62, twin: false, text: "A shape begins to show. The mathematics says where the grains should go. That is a claim, and it is labelled as one." },
  { title: "An experiment", label: "Experimental", settle: 1, twin: false, text: "The plate is driven and the figure is sharp. Data, photographs and method are attached, so anyone can see what was done." },
  { title: "A replication", label: "Independently replicated", settle: 1, twin: true, text: "Someone outside the team drives a second plate and the same figure appears. Only this earns the last label, and it names who checked and what they checked." },
];
