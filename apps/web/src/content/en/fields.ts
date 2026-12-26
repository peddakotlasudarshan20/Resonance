import type { FieldKey } from "@/lib/fields";

export const FIELD_TEXT: Record<FieldKey, { name: string; short: string; seeks: string; offers: string; from: FieldKey[] }> = {
  physics: { name: "Physics", short: "Physics", seeks: "someone to build the instrument, and someone to check the mathematics", offers: "models of how a thing should behave, and ways to measure whether it does", from: ["electronics", "mathematics"] },
  chemistry: { name: "Chemistry", short: "Chemistry", seeks: "computation to narrow down candidates, and field samples to test on", offers: "synthesis, analysis and knowledge of what is safe to mix", from: ["computer-science", "environment"] },
  mathematics: { name: "Mathematics", short: "Maths", seeks: "a real problem with real data behind it", offers: "a model, a proof, or a clear reason why something cannot work", from: ["physics", "biology"] },
  electronics: { name: "Electronics", short: "Electronics", seeks: "a problem worth building for, and people who can write the software", offers: "circuits, sensors and a working prototype", from: ["medicine", "computer-science"] },
  "computer-science": { name: "Computer Science", short: "Computing", seeks: "data nobody has organised yet, and experts who can say what it means", offers: "software, simulation and models that learn from data", from: ["medicine", "agriculture"] },
  biology: { name: "Biology", short: "Biology", seeks: "statistics for messy samples, and instruments for small ones", offers: "experiments on living things, and patience with them", from: ["mathematics", "electronics"] },
  medicine: { name: "Medicine", short: "Medicine", seeks: "engineers to build devices, and analysts to read results honestly", offers: "knowledge of what patients need and what a clinic can use", from: ["electronics", "computer-science"] },
  agriculture: { name: "Agriculture", short: "Farming", seeks: "cheap sensors, better forecasts and soil chemistry", offers: "fields to test in, and people who will use what works", from: ["electronics", "chemistry"] },
  environment: { name: "Environment", short: "Environment", seeks: "instruments that survive outdoors, and models of slow change", offers: "field sites, long records and urgent questions", from: ["physics", "mathematics"] },
  other: { name: "Other fields", short: "Other", seeks: "technical partners who will take a human question seriously", offers: "economics, history, language, design, and why people act as they do", from: ["computer-science", "medicine"] },
};
