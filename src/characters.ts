// The cast. Ten people are written by hand; the rest of the world is generated per run (world.ts).
// Everything here is fiction: invented people, invented companies.

import type {
  CandidateState, CharState, CharType, CustomerState, InvestorState, Topic,
} from "./types.ts";
import { type HasRng, randInt, randRange, roundTo } from "./rng.ts";
import { RESTAURANTS, type Market } from "./market.ts";
import { buildGraph as buildGraph2, generateWorld as generateWorld2 } from "./legacy2.ts";
import { buildGraph, CONCERN_FEATURE, generateWorld, type PersonKind, type World, type WorldProfile } from "./world.ts";

export type CharacterProfile = WorldProfile;

type Authored = Omit<WorldProfile, "kind" | "voiceId" | "tags" | "city" | "knows" | "fitHint" | "personalLine">;
const AUTHORED_KIND: Record<string, PersonKind> = {
  margo: "angel", daniel: "seed", tessa: "multi", arjun: "engineer", chloe: "sales", sam: "designer", rosa: "small", antoine: "small", dee: "mid", bao: "large",
};

const AUTHORED: Authored[] = [
  {
    id: "margo", type: "investor", name: "Margo Okafor-Lindqvist", first: "Margo",
    role: "Angel investor", org: "ex-COO, Parcelhop",
    about:
      "Ran operations at Parcelhop, a same-day delivery company, as it grew from 12 people to 900. Now writes small first checks into unglamorous software for small businesses. Says her test is whether a founder can explain the business in three lines. No patience for buzzwords.",
    hooks: ["parcelhop", "operations", "operator", "three lines", "small business", "unglamorous", "first check", "buzzword"],
    voice: "Blunt and fast. Short sentences, dry humour, no pleasantries, no buzzwords. Often starts lower-case.",
    signoff: "M",
  },
  {
    id: "daniel", type: "investor", name: "Daniel Reyes-Whitfield", first: "Daniel",
    role: "Partner", org: "Lanternfish Ventures",
    about:
      "Leads seed rounds at Lanternfish Ventures, a $70M fund that backs “boring software for overlooked industries”: restaurants, trades, logistics. Publishes a yearly memo on vertical software margins. Known for careful diligence. He will ask for your numbers and he will check them.",
    hooks: ["lanternfish", "boring software", "overlooked industries", "vertical software", "memo", "margins", "diligence", "trades", "logistics"],
    voice: "Polite, structured and precise. Talks in numbers and next steps. Never gushes.",
    signoff: "Best,\nDaniel",
  },
  {
    id: "tessa", type: "investor", name: "Tessa Voronova", first: "Tessa",
    role: "Principal", org: "Halcyon Ridge Capital",
    about:
      "Principal at Halcyon Ridge Capital, a multi-stage firm known for AI infrastructure bets. Moves fast when a round is competitive and ignores it when it is not. Reads email on her phone between board meetings and answers in one or two lines.",
    hooks: ["halcyon", "ai infrastructure", "multi-stage", "competitive", "board meeting"],
    voice: "Terse. One to three short lines, no greeting, no pleasantries. Wants to know who else is in the round.",
    signoff: "T",
  },
  {
    id: "arjun", type: "candidate", name: "Arjun Balasubramanian", first: "Arjun",
    role: "Senior backend engineer", org: "Mesa Systems",
    about:
      "Eight years at Mesa Systems building payment-reconciliation pipelines. Maintains an open-source OCR library for receipts on the side. Wants real ownership of a system, and wants to know the company will still exist in six months.",
    hooks: ["mesa", "reconciliation", "pipelines", "ocr", "open-source", "open source", "receipts", "ownership"],
    voice: "A careful engineer. Direct questions, sometimes as a short list. A little wary of founders who oversell.",
    signoff: "Arjun",
  },
  {
    id: "chloe", type: "candidate", name: "Chloé Fontaine-Mbeki", first: "Chloé",
    role: "Regional sales lead", org: "Griddle POS",
    about:
      "Has sold point-of-sale systems to independent restaurants for six years at Griddle POS and knows half the owners in the Bay Area by first name. Motivated by commission, and by selling things her customers will not regret buying.",
    hooks: ["griddle", "point-of-sale", "point of sale", "independent restaurants", "commission", "owners", "bay area"],
    voice: "Upbeat, quick and commercial. Friendly but always steering toward the deal.",
    signoff: "Chloé",
  },
  {
    id: "sam", type: "candidate", name: "Sam Whitehorse", first: "Sam",
    role: "Product designer", org: "Freelance",
    about:
      "Designs tools for people who work on their feet: kitchen display screens, a clinic check-in app, a tool-rental kiosk. Freelances by choice and is careful about joining companies with short runways. Cares that software respects the people stuck using it.",
    hooks: ["kitchen display", "on their feet", "clinic", "kiosk", "freelance", "respects", "stuck using"],
    voice: "Warm, considered, slightly wry. Asks who the user is before anything else.",
    signoff: "Sam W.",
  },
  {
    id: "rosa", type: "customer", name: "Rosa Delgado-Park", first: "Rosa",
    role: "Owner", org: "Three Sisters Taqueria",
    about:
      "Runs three taquerias and a commissary kitchen with her two sisters. Does the books herself at midnight and is six weeks behind on supplier invoices. Uses Griddle POS. Decides fast and counts every dollar.",
    hooks: ["three sisters", "taqueria", "commissary", "invoices", "midnight", "griddle", "six weeks"],
    voice: "Warm, practical, a bit harried. Plain words, no jargon. Writes between services.",
    signoff: "Rosa",
  },
  {
    id: "antoine", type: "customer", name: "Antoine Bellamy-Sato", first: "Antoine",
    role: "Chef-owner", org: "Maison Sato",
    about:
      "Chef-owner of Maison Sato, a 38-seat tasting-menu restaurant. Tracks food cost on paper because every system he has tried took more time than it saved. Suspicious of software, and of anyone in a hurry.",
    hooks: ["maison sato", "tasting menu", "tasting-menu", "38-seat", "38 seat", "food cost", "on paper", "chef"],
    voice: "Formal, dry and a little impatient. Precise sentences. Does not use exclamation marks.",
    signoff: "A. Bellamy-Sato",
  },
  {
    id: "dee", type: "customer", name: "Dolores “Dee” Kowalczyk", first: "Dee",
    role: "Controller", org: "Big Fork Restaurant Group",
    about:
      "Controller at Big Fork Restaurant Group, nine casual-dining locations. Closes the books every month in LedgerLeaf and has caught three vendors double-billing this year. Will not adopt anything without an audit trail.",
    hooks: ["big fork", "nine locations", "controller", "ledgerleaf", "double-billing", "double billing", "audit trail", "closes the books", "month-end", "month end"],
    voice: "Exacting and skeptical but fair. Likes numbered points. Signs with her full name.",
    signoff: "Dee Kowalczyk",
  },
  {
    id: "bao", type: "customer", name: "Bao Nguyen-Okonkwo", first: "Bao",
    role: "COO", org: "Fernhill Coffee Co.",
    about:
      "COO of Fernhill Coffee Co., 22 franchise cafés across three states. Fighting food-cost variance between locations and wants one report that shows it. Any vendor has to pass a security questionnaire and a 30-day proof.",
    hooks: ["fernhill", "franchise", "22 caf", "variance", "three states", "security questionnaire", "30-day", "locations"],
    voice: "Corporate but friendly. Process-minded, clear asks, mentions procurement steps.",
    signoff: "Bao",
  },
];

// [tags, city, what a careful reader would conclude about fit, a line that shows the profile was read]
const AUTHORED_EXTRA: Record<string, [string[], string, 0 | 1 | 2, string]> = {
  margo: [["Angel", "small-business software", "operations"], "San Francisco", 2, "You ran operations at Parcelhop, so you know what unglamorous small business software has to do."],
  daniel: [["Seed fund", "vertical software", "overlooked industries"], "San Francisco", 2, "Your Lanternfish memo on vertical software margins is why I am writing to you about boring software for an overlooked industry."],
  tessa: [["Multi-stage fund", "AI infrastructure"], "San Francisco", 0, "I know Halcyon is known for AI infrastructure and that you move when a round is competitive."],
  arjun: [["Engineer", "Senior backend engineer", "Mesa Systems"], "Oakland", 2, "Your open-source OCR library for receipts is the reason I am writing, and Mesa's reconciliation work is the closest thing to what we do."],
  chloe: [["Sales", "Regional sales lead", "Griddle POS"], "Oakland", 2, "You sold Griddle POS to independent restaurants door to door, so you know every owner we want."],
  sam: [["Designer", "Product designer", "Freelance"], "Berkeley", 2, "Your kitchen display screens and the clinic check-in app, built for people on their feet, are why I thought of you."],
  rosa: [["Independent", "Oakland", "Books are a pain"], "Oakland", 2, "Three Sisters has three taquerias and a commissary, and I know the invoices pile up until midnight."],
  antoine: [["Independent", "San Francisco", "Getting by"], "San Francisco", 1, "At Maison Sato, a 38-seat tasting menu room, your time is the one thing that cannot be wasted, and I know you track food cost on paper."],
  dee: [["Group, 9 locations", "San Jose", "Books are a pain"], "San Jose", 1, "Big Fork runs nine locations and you close the books in LedgerLeaf yourself, so I know nothing gets past you."],
  bao: [["Chain, 22 locations", "Sacramento", "Books are a pain"], "Sacramento", 2, "Fernhill has 22 franchise cafés in three states, and variance between locations is exactly where we help."],
};

/** Everyone in the current world. These are filled in place by installWorld. */
export const PROFILES: CharacterProfile[] = [];
export const PROFILE_BY_ID: Record<string, CharacterProfile> = {};
export const ORDER: string[] = [];

let world: World = { profiles: [], states: {}, openers: [] };
let withAuthored = true;

/**
 * Populate the starting world for a seed and a market. The same pair always gives the same people
 * and the same ties. The built-in restaurant market also has ten hand-written people in it; a
 * market made from the player's own idea has nobody who was written in advance.
 */
export function installWorld(seed: number, market: Market = RESTAURANTS): string[] {
  world = generateWorld(seed, market);
  withAuthored = market.id === "restaurants";
  const authored: CharacterProfile[] = !withAuthored ? [] : AUTHORED.map((a) => {
    const [tags, city, fitHint, personalLine] = AUTHORED_EXTRA[a.id]!;
    return { ...a, kind: AUTHORED_KIND[a.id]!, voiceId: a.id, tags, city, knows: [], fitHint, personalLine };
  });
  const all = [...authored, ...world.profiles];
  buildGraph(seed, all);
  const by = Object.fromEntries(all.map((p) => [p.id, p]));
  const tie = (a: string, b: string) => {
    if (!by[a] || !by[b]) return;
    if (!by[a]!.knows.includes(b)) by[a]!.knows.push(b);
    if (!by[b]!.knows.includes(a)) by[b]!.knows.push(a);
  };
  tie("margo", "daniel");
  tie("daniel", "tessa");
  tie("rosa", "chloe");
  PROFILES.length = 0;
  PROFILES.push(...all);
  ORDER.length = 0;
  ORDER.push(...all.map((p) => p.id));
  for (const k of Object.keys(PROFILE_BY_ID)) delete PROFILE_BY_ID[k];
  Object.assign(PROFILE_BY_ID, by);
  return withAuthored ? ["rosa", "margo", "arjun"] : world.openers;
}
installWorld(1);

/** Make the world exactly these people. Used when a saved run is opened. */
export function setPeople(list: CharacterProfile[]): void {
  PROFILES.length = 0;
  ORDER.length = 0;
  for (const k of Object.keys(PROFILE_BY_ID)) delete PROFILE_BY_ID[k];
  withAuthored = list.some((p) => p.id === "margo");
  registerPeople(list);
}

const KIND_BY_TAG: Record<string, PersonKind> = {
  Independent: "small", Group: "mid", Chain: "large", Angel: "angel", "Seed fund": "seed", "Multi-stage fund": "multi",
  Engineer: "engineer", Sales: "sales", Designer: "designer",
};
/** People saved by the previous version carry no kind; their first tag says what they are. */
export function kindOf(p: { id: string; type: CharType; tags: string[] }): PersonKind {
  return AUTHORED_KIND[p.id] ?? KIND_BY_TAG[(p.tags[0] ?? "").split(",")[0]!] ?? (p.type === "customer" ? "small" : p.type === "investor" ? "seed" : "engineer");
}

/** The starting cast exactly as the previous version made it for this seed. */
export function legacyPeople(seed: number): CharacterProfile[] {
  const w = generateWorld2(seed);
  const authored = AUTHORED.map((a) => {
    const [tags, city, fitHint, personalLine] = AUTHORED_EXTRA[a.id]!;
    return { ...a, voiceId: a.id, tags, city, knows: [] as string[], fitHint, personalLine };
  });
  const all = [...authored, ...w.profiles] as CharacterProfile[];
  buildGraph2(seed, all);
  const by = Object.fromEntries(all.map((p) => [p.id, p]));
  for (const [a, b] of [["margo", "daniel"], ["daniel", "tessa"], ["rosa", "chloe"]] as const) {
    if (!by[a]!.knows.includes(b)) by[a]!.knows.push(b);
    if (!by[b]!.knows.includes(a)) by[b]!.knows.push(a);
  }
  for (const p of all) p.kind = kindOf(p);
  return all;
}

/** Add people who were found during play to the world. */
export function registerPeople(list: CharacterProfile[]): void {
  for (const p of list) {
    if (!PROFILE_BY_ID[p.id]) {
      PROFILES.push(p);
      ORDER.push(p.id);
      PROFILE_BY_ID[p.id] = p;
    }
    for (const k of p.knows) {
      const o = PROFILE_BY_ID[k];
      if (o && !o.knows.includes(p.id)) o.knows.push(p.id);
    }
  }
}

export { generateWorld };

function base(id: string, type: CharType, trust: number, speed: [number, number], diligence: number) {
  return {
    id, type, trust, unanswered: 0, lastEmailDay: 0, pendingReplyId: null, pending: null as Topic | "metrics" | null,
    blocked: false, mutedUntil: 0, injections: 0, softPass: null, noChangeCount: 0, speed, diligence, contacted: false,
    warm: null as string | null, introsGiven: 0,
  };
}

/** Roll the hidden side of every character for one run. Call installWorld(seed) first. */
export function rollCharacters(s: HasRng): Record<string, CharState> {
  const margo: InvestorState = {
    ...base("margo", "investor", 46, [1, 2], 0.35), type: "investor", stage: "cold", lead: false,
    thesisFit: randRange(s, 0.78, 0.92), bar: roundTo(randRange(s, 850, 1150), 50),
    check: roundTo(randRange(s, 40_000, 75_000), 5_000), anchorPost: roundTo(randRange(s, 10e6, 13e6), 0.5e6),
    flex: 0.1, fomo: 0.5, question: "traction", claimedMrr: 0, lieOpen: false, caughtLie: false, hasMetricsDay: 0, meetingDay: 0,
  };
  const daniel: InvestorState = {
    ...base("daniel", "investor", 40, [2, 3], 0.85), type: "investor", stage: "cold", lead: true,
    thesisFit: randRange(s, 0.72, 0.88), bar: roundTo(randRange(s, 3600, 4600), 100),
    check: roundTo(randRange(s, 2.6e6, 3.4e6), 0.1e6), anchorPost: roundTo(randRange(s, 16e6, 20e6), 0.5e6),
    flex: randRange(s, 0.1, 0.18), fomo: 0.8, question: "traction", claimedMrr: 0, lieOpen: false, caughtLie: false, hasMetricsDay: 0, meetingDay: 0,
  };
  const tessa: InvestorState = {
    ...base("tessa", "investor", 34, [1, 2], 0.6), type: "investor", stage: "cold", lead: true,
    thesisFit: randRange(s, 0.28, 0.42), bar: roundTo(randRange(s, 6000, 7500), 100),
    check: roundTo(randRange(s, 3.6e6, 4.4e6), 0.1e6), anchorPost: roundTo(randRange(s, 21e6, 26e6), 0.5e6),
    flex: randRange(s, 0.14, 0.24), fomo: 2.2, question: "round", claimedMrr: 0, lieOpen: false, caughtLie: false, hasMetricsDay: 0, meetingDay: 0,
  };

  const arjun: CandidateState = {
    ...base("arjun", "candidate", 44, [1, 2], 0.5), type: "candidate", stage: "cold", role: "engineer",
    salaryAsk: roundTo(randRange(s, 155_000, 172_000), 1_000), minSalary: roundTo(randRange(s, 112_000, 124_000), 1_000),
    equityAsk: roundTo(randRange(s, 1.3, 1.8), 0.05), wSalary: 0.5, riskMinRunway: 3,
    deadlineDay: randInt(s, 34, 42), question: "runway", questionAnswered: false, motivator: "tech", pitched: false, readySent: false, offersRejected: 0, skill: 1,
    salary: 0, equityPct: 0, hiredDay: 0,
  };
  const chloe: CandidateState = {
    ...base("chloe", "candidate", 48, [1, 2], 0.3), type: "candidate", stage: "cold", role: "sales",
    salaryAsk: roundTo(randRange(s, 112_000, 126_000), 1_000), minSalary: roundTo(randRange(s, 88_000, 98_000), 1_000),
    equityAsk: roundTo(randRange(s, 0.5, 0.75), 0.05), wSalary: 0.72, riskMinRunway: 2,
    deadlineDay: randInt(s, 48, 60), question: "product", questionAnswered: false, motivator: "salary", pitched: false, readySent: false, offersRejected: 0, skill: 1,
    salary: 0, equityPct: 0, hiredDay: 0,
  };
  const sam: CandidateState = {
    ...base("sam", "candidate", 46, [1, 3], 0.3), type: "candidate", stage: "cold", role: "designer",
    salaryAsk: roundTo(randRange(s, 98_000, 110_000), 1_000), minSalary: roundTo(randRange(s, 76_000, 86_000), 1_000),
    equityAsk: roundTo(randRange(s, 0.4, 0.6), 0.05), wSalary: 0.6, riskMinRunway: 4,
    deadlineDay: 0, question: "mission", questionAnswered: false, motivator: "mission", pitched: false, readySent: false, offersRejected: 0, skill: 1,
    salary: 0, equityPct: 0, hiredDay: 0,
  };

  const cus = (id: string, trust: number, speed: [number, number], fit: [number, number], budget: [number, number],
    concern: Topic, qualityBar: number, pilotDays: [number, number], diligence: number, refsNeeded: number): CustomerState => ({
    ...base(id, "customer", trust, speed, diligence), type: "customer", stage: "cold",
    fit: randRange(s, fit[0], fit[1]), budget: roundTo(randRange(s, budget[0], budget[1]), 10),
    concern, concernResolved: false, qualityBar, refsNeeded, price: 0, pilotDays: randInt(s, pilotDays[0], pilotDays[1]),
    issueOpen: false, issueHandled: false, extended: false,
    segment: refsNeeded === 0 ? "independent" : refsNeeded > 1 ? "chain" : "group",
    needs: [...(CONCERN_FEATURE[concern] ? [CONCERN_FEATURE[concern]!] : []), ...(refsNeeded === 0 ? [] : ["multi" as const])],
    promised: false,
  });
  const rosa = cus("rosa", 52, [1, 2], [0.8, 0.95], [400, 520], "price", 0.3, [8, 10], 0.2, 0);
  const antoine = cus("antoine", 36, [2, 3], [0.5, 0.7], [300, 420], "onboarding", 0.36, [10, 12], 0.3, 0);
  const dee = cus("dee", 38, [2, 3], [0.45, 0.85], [1200, 1600], rand2(s) ? "accuracy" : "integration", 0.45, [12, 15], 0.7, 1);
  const bao = cus("bao", 40, [2, 4], [0.6, 0.8], [2000, 2800], "security", 0.55, [14, 18], 0.6, 1.5);

  const generated: Record<string, CharState> = JSON.parse(JSON.stringify(world.states));
  if (!withAuthored) return generated;
  return { margo, daniel, tessa, arjun, chloe, sam, rosa, antoine, dee, bao, ...generated };
}

function rand2(s: HasRng): boolean {
  return randRange(s, 0, 1) < 0.5;
}
