import type { FieldKey } from "@/lib/fields";

type Pair = `${FieldKey}+${FieldKey}`;

/** One real kind of project for every two fields. Keys are in alphabetical order. */
const PAIRS: Partial<Record<Pair, string>> = {
  "agriculture+biology": "find soil microbes that help millet survive a dry month",
  "agriculture+chemistry": "make a fertiliser that releases nitrogen only when roots need it",
  "agriculture+computer-science": "spot leaf disease early from an ordinary phone photo",
  "agriculture+electronics": "build a soil moisture probe a small farm can afford",
  "agriculture+environment": "measure how much carbon a mixed field really stores",
  "agriculture+mathematics": "plan planting dates from thirty years of patchy rainfall records",
  "agriculture+medicine": "trace how pesticide residue reaches drinking water and people",
  "agriculture+other": "learn why a proven irrigation method is not being adopted",
  "agriculture+physics": "cool harvested vegetables overnight without electricity",
  "biology+chemistry": "test plant extracts for compounds that slow resistant bacteria",
  "biology+computer-science": "teach a model to count cells the way an expert does",
  "biology+electronics": "record signals from a plant as it responds to drought",
  "biology+environment": "map which insects return first to a restored wetland",
  "biology+mathematics": "model how two species share one shrinking habitat",
  "biology+medicine": "find an early marker for anaemia in a drop of blood",
  "biology+other": "record local names and uses of plants before they are lost",
  "biology+physics": "measure the forces that let a gecko foot hold and release",
  "chemistry+computer-science": "predict which catalysts are worth the cost of making",
  "chemistry+electronics": "print a sensor that detects ammonia at low cost",
  "chemistry+environment": "pull fluoride out of well water with local clay",
  "chemistry+mathematics": "explain why one reaction swings between two colours",
  "chemistry+medicine": "design a tablet coating that survives heat and humidity",
  "chemistry+other": "reconstruct how old temple pigments were mixed",
  "chemistry+physics": "find why a battery electrode cracks after fifty charges",
  "computer-science+electronics": "run a hearing model on a chip that costs less than lunch",
  "computer-science+environment": "forecast street flooding an hour before it happens",
  "computer-science+mathematics": "prove when a learned model can be trusted",
  "computer-science+medicine": "flag eye scans that need a specialist this week",
  "computer-science+other": "build speech tools for a language with few recordings",
  "computer-science+physics": "simulate a plasma that no student lab could contain",
  "electronics+environment": "hang air sensors along one road and compare every hour",
  "electronics+mathematics": "recover a faint signal buried in noise",
  "electronics+medicine": "build a low-cost patient monitor",
  "electronics+other": "design a reading aid with the people who will use it",
  "electronics+physics": "build a magnetometer for a school rooftop",
  "environment+mathematics": "estimate a river's yearly flow from a few measurements",
  "environment+medicine": "link hot nights to hospital visits, street by street",
  "environment+other": "work out what a village gains from its own solar grid",
  "environment+physics": "shape a small turbine for slow, uneven wind",
  "mathematics+medicine": "find the shortest course of treatment that still works",
  "mathematics+other": "model how a rumour, or a good idea, crosses a town",
  "mathematics+physics": "turn a puzzling measurement into an equation that predicts the next",
  "medicine+other": "find out why patients stop a treatment that helps them",
  "medicine+physics": "image a joint clearly with a much weaker magnet",
  "other+physics": "date a stone tool without damaging it",
};

export function pairText(a: FieldKey, b: FieldKey): string {
  return PAIRS[[a, b].sort().join("+") as Pair]!;
}
