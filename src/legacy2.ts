// The people generator from the previous version, kept unchanged so that runs saved by that version can
// still be opened: their starting cast is rebuilt here once and then stored in the save. Not used for new runs.
// @ts-nocheck
// The rest of the world. Besides the ten written-by-hand people, every run is populated with
// several dozen more: restaurant owners, finance and operations people at groups and chains,
// angels and funds with their own interests, and people you might hire. All invented.
// Public profiles carry real signals about fit; the numbers behind them stay hidden.

import type {
  CandidateRole, CandidateState, CharState, CharType, CustomerState, FeatureId, InvestorState, Topic,
} from "./types.ts";

export interface WorldProfile {
  id: string;
  type: CharType;
  name: string;
  first: string;
  role: string;
  org: string;
  about: string;
  hooks: string[];
  voice: string;
  signoff: string;
  voiceId: string; // which hand-written voice their scripted replies use
  tags: string[]; // short public facts, shown on the profile and searchable
  city: string;
  knows: string[]; // who they could introduce you to
  fitHint: 0 | 1 | 2; // what a careful reader of the profile would conclude: poor, possible, strong
  personalLine: string; // a sentence that shows the profile was read (used by bot players)
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Marisol", "Kenji", "Priya", "Tomás", "Aaliyah", "Dmitri", "Noor", "Luca", "Wanjiru", "Hana", "Mateo", "Ingrid", "Kofi", "Leila", "Jonas", "Amara", "Sunil", "Beatriz", "Ravi", "Odile", "Tavita", "Yusuf", "Nadia", "Emeka", "Sofia", "Darius", "Mei", "Callum", "Zara", "Ikaika", "Renata", "Anders", "Farah", "Joaquín", "Thandi", "Elias", "Mirae", "Otis", "Paloma", "Viktor", "Imani", "Soren", "Lucía", "Bashir", "Greta", "Dev", "Marguerite", "Tariq", "Anouk", "Cyrus", "Nia", "Henrik", "Xiomara", "Idris", "Maeve", "Rohan", "Catalina", "Emre", "Signe", "Jalen"];
const LAST = ["Alvarado", "Tanaka", "Raghunathan", "Okonjo", "Lindgren", "Castellanos", "Haddad", "Moretti", "Kamau", "Nakamura", "Villanueva", "Sorensen", "Boateng", "Farahani", "Weiss", "Adeyemi", "Krishnan", "Duarte", "Petrov", "Laurent", "Faleolo", "Demir", "Rahman", "Nwosu", "Marchetti", "Hosseini", "Zhou", "MacAllister", "Qureshi", "Kahale", "Figueroa", "Nyström", "Siddiqui", "Montoya", "Dlamini", "Brandt", "Seo", "Whitaker", "Rojas", "Sokolov", "Mensah", "Halvorsen", "Escobar", "Karimi", "Lund", "Mehta", "Beaumont", "Aziz", "Visser", "Jafari", "Abara", "Eklund", "Zamora", "Osei", "Gallagher", "Bhatt", "Ibarra", "Yilmaz", "Dahl", "Carver"];
const CITIES = ["Oakland", "San Francisco", "Berkeley", "San Jose", "Daly City", "Palo Alto", "Walnut Creek", "Fremont", "Sacramento", "Santa Cruz"];

// [name, what it is, a word the player might echo]
const INDEPENDENTS: [string, string, string][] = [
  ["Little Finch Bakery", "a neighborhood bakery", "bakery"], ["Sal y Limón", "a ceviche counter with a line out the door", "ceviche"],
  ["Copper Kettle Café", "an all-day café", "café"], ["Night Heron Ramen", "a 24-seat ramen shop", "ramen"],
  ["Persimmon Kitchen", "a farm-to-table dinner spot", "farm-to-table"], ["Two Rivers Deli", "a deli and sandwich shop", "deli"],
  ["La Ventana Cocina", "a family Mexican restaurant with two locations", "two locations"], ["Blue Door Dumplings", "a dumpling house", "dumpling"],
  ["Fig & Thistle", "a wine bar with a small kitchen", "wine bar"], ["Harbor Light Fish House", "a seafood restaurant", "seafood"],
  ["Tía Lupe's", "a taqueria and catering kitchen", "catering"], ["Moss Street Pizza", "a wood-fired pizzeria", "pizzeria"],
  ["Juniper Tea Room", "a tea room and lunch counter", "tea room"], ["The Brass Whisk", "a brunch restaurant", "brunch"],
  ["Paper Lantern Noodles", "a noodle bar with two locations", "noodle"], ["Red Clay Barbecue", "a barbecue joint", "barbecue"],
  ["Saffron Cart Catering", "a catering company", "catering"], ["Wild Fennel", "a vegetarian bistro", "bistro"],
  ["Open Flame Pupusería", "a pupusería", "pupusería"], ["Corner Crumb Bakery", "a bakery with a wholesale route", "wholesale"],
  ["Sunrise Dosa House", "a South Indian breakfast spot", "dosa"], ["Golden Pothos Café", "a plant-filled café", "café"],
];
const GROUPS: [string, number][] = [
  ["Tidewater Hospitality", 6], ["Oak & Ember Restaurant Group", 11], ["Northgate Dining Collective", 5], ["Marigold Kitchens", 8],
  ["Second Street Hospitality", 14], ["Plumb Line Restaurants", 7], ["Lark & Lantern Group", 4], ["Stonefruit Hospitality", 9], ["Greenbelt Eateries", 12],
];
const CHAINS: [string, number, number][] = [
  ["Hearth Loaf Bakery Cafés", 31, 4], ["Pacific Bowl Co.", 18, 2], ["Cinder Coffee Roasters", 44, 5], ["Yolk House", 27, 3], ["Verde Wraps", 16, 2],
];

// [sentence, hooks, fit class]
const PAINS: [string, string[], 0 | 1 | 2][] = [
  ["Does the books after close and is two months behind on supplier invoices.", ["after close", "two months behind", "supplier invoices"], 2],
  ["Lost the bookkeeper in the spring and has kept invoices in a shoebox since.", ["shoebox", "lost the bookkeeper", "bookkeeper"], 2],
  ["Was double-billed by a produce supplier twice this year and only caught one.", ["double-billed", "produce supplier"], 2],
  ["Spends Sunday nights typing invoices into a spreadsheet.", ["sunday nights", "spreadsheet"], 2],
  ["Pays a part-time bookkeeper who comes in twice a month.", ["part-time bookkeeper", "twice a month"], 1],
  ["Tracks food cost in a spreadsheet that mostly works.", ["food cost", "spreadsheet"], 1],
  ["Has tried two bookkeeping apps and dropped both.", ["two bookkeeping apps", "dropped both"], 1],
  ["Has a full-time bookkeeper and likes the way things are.", ["full-time bookkeeper"], 0],
  ["A spouse who is an accountant keeps the books.", ["accountant"], 0],
  ["Signed a three-year contract with another back-office system last month.", ["three-year contract"], 0],
];
const GROUP_PAINS: [string, string[], 0 | 1 | 2][] = [
  ["Closes the books by hand across locations, and it takes eleven days.", ["eleven days", "closes the books", "by hand"], 2],
  ["Reconciles supplier statements one location at a time.", ["supplier statements", "one location at a time"], 2],
  ["Has one accounts-payable clerk and a growing backlog.", ["accounts-payable", "backlog"], 1],
  ["Runs a full ERP with an in-house accounting team.", ["erp", "in-house accounting"], 0],
];
const CHAIN_PAINS: [string, string[], 0 | 1 | 2][] = [
  ["Cannot see food-cost variance between locations until the quarter is over.", ["variance", "food-cost", "quarter"], 2],
  ["Franchisees send invoices by photo, fax and guesswork.", ["franchisees", "by photo"], 2],
  ["Has a shared-services team that keys invoices for every location.", ["shared-services", "keys invoices"], 1],
  ["Rolled out a new enterprise finance suite this year.", ["enterprise finance suite"], 0],
];
const CONCERN_HINT: Record<string, [string, string]> = {
  price: ["Watches every dollar.", "every dollar"],
  onboarding: ["Has no time to learn new software.", "no time to learn"],
  accuracy: ["Does not trust anything that guesses.", "anything that guesses"],
  integration: ["Everything has to land in LedgerLeaf.", "ledgerleaf"],
  security: ["Any vendor has to pass a security review.", "security review"],
};
const POS: [string, string][] = [["Uses Griddle POS.", "griddle"], ["Takes orders on Tallyho POS.", "tallyho"], ["Still runs a cash register and a paper ledger.", "paper ledger"]];

// [background, focus tags, fit class]
const ANGELS: [string, string[], 0 | 1 | 2][] = [
  ["ex-VP Product, Griddle POS", ["restaurant tech", "small-business software"], 2],
  ["ex-founder, Ledgerly (acquired)", ["fintech", "back-office software"], 2],
  ["ex-CFO, Brightside Burger Co.", ["restaurants", "finance operations"], 2],
  ["ex-GM, Parcelhop Markets", ["marketplaces", "logistics"], 1],
  ["ex-partner, Orchard Payments", ["payments", "fintech"], 1],
  ["ex-head of growth, Looplane", ["consumer apps", "social"], 0],
  ["early engineer, Quillstack", ["developer tools", "AI infrastructure"], 0],
];
// [fund, description, focus tags, fit class]
const FUNDS: [string, string, string[], 0 | 1 | 2][] = [
  ["Kiln Street Ventures", "a $45M seed fund", ["vertical software", "small business"], 2],
  ["Tack & Jib Capital", "a $60M seed fund", ["fintech", "back-office automation"], 2],
  ["Longshore Capital", "a $50M seed fund", ["food supply chain", "logistics"], 1],
  ["Undergrowth Ventures", "a $30M pre-seed fund", ["marketplaces", "local commerce"], 1],
  ["Parallax Seed", "a $120M seed fund", ["developer tools", "AI infrastructure"], 0],
  ["Bellwether Health Partners", "a $90M fund", ["healthcare", "clinical software"], 0],
  ["Afterimage Ventures", "a $40M fund", ["consumer", "creator tools"], 0],
];
const MULTI: [string, string[], 0 | 1 | 2][] = [
  ["Meridian Crest Partners", ["enterprise software", "AI"], 0],
  ["Granite Arc Capital", ["fintech", "vertical software"], 1],
];
const HABITS: [string, string, [number, number], number][] = [
  ["Answers founders within a day and says no quickly.", "says no quickly", [1, 2], 0.5],
  ["Slow to reply and thorough once engaged.", "thorough", [2, 4], 0.85],
  ["Likes to hear from a customer before a second conversation.", "hear from a customer", [1, 3], 0.7],
  ["Reads every update a founder sends, even after passing.", "every update", [1, 3], 0.6],
];

// [title, employer, what they did, hooks]
const ENGINEERS: [string, string, string, string[]][] = [
  ["Staff engineer", "Tallyho POS", "Built the invoicing service that 9,000 restaurants run on.", ["tallyho", "invoicing service"]],
  ["Senior machine-learning engineer", "Quillstack", "Trains document-extraction models and is tired of demos that never ship.", ["quillstack", "document-extraction", "never ship"]],
  ["Backend engineer", "Parcelhop", "Kept the dispatch system up through three holiday seasons.", ["parcelhop", "dispatch system"]],
  ["Full-stack engineer", "Freelance", "Has shipped four small-business products alone, end to end.", ["freelance", "end to end", "small-business products"]],
  ["Engineering manager", "Ledgerly", "Ran the ledger-sync team and misses writing code.", ["ledgerly", "ledger-sync", "writing code"]],
];
const SALES: [string, string, string, string[]][] = [
  ["Account executive", "Tallyho POS", "Top of the leaderboard two years running, selling to owner-operators.", ["tallyho", "leaderboard", "owner-operators"]],
  ["Sales manager", "Orchard Payments", "Built a six-person team that sells card processing to restaurant groups.", ["orchard", "restaurant groups", "card processing"]],
  ["Wholesale account lead", "Crate & Barrow Foods", "Delivers to 200 kitchens and knows which ones pay late.", ["crate & barrow", "200 kitchens", "pay late"]],
];
const DESIGNERS: [string, string, string, string[]][] = [
  ["Senior product designer", "Looplane", "Designed onboarding that doubled activation, then got bored of consumer apps.", ["looplane", "onboarding", "activation"]],
  ["Design lead", "Ledgerly", "Made accounting screens that bookkeepers did not hate.", ["ledgerly", "accounting screens", "bookkeepers"]],
  ["Designer and researcher", "Freelance", "Sits in kitchens and watches people work before drawing anything.", ["freelance", "kitchens", "watches people work"]],
];

// Parts for people who are found later, when the player goes looking. Combined, they do not run out.
const NAME_A = ["Iron Kettle", "Salt Fork", "Lemon Verbena", "Old Mill", "Tin Roof", "Green Lantern", "Pine & Poppy", "Second Story", "Lucky Hen", "Stone Oven", "River Wren", "Olive Branch", "Painted Gate", "Driftwood", "Honeycomb", "Black Sesame", "Camellia", "Cedar Plank", "Marrow & Rye", "Quiet Fox", "Tall Fennel", "North Star", "Amber Lantern", "Silver Spoon", "Wild Plum", "Copper Pot", "Little Owl", "Sweet Basil", "Rosewater", "Blue Heron", "Smoke & Salt", "Paper Crane", "Yellow Door", "Brick Lane", "Sea Glass", "Hazel", "Morning Glory", "Three Coins", "Red Poppy", "Midnight Sun"];
const KIND_B: [string, string, string][] = [
  ["Bakery", "a neighborhood bakery", "bakery"], ["Café", "an all-day café", "café"], ["Ramen", "a ramen shop", "ramen"],
  ["Kitchen", "a dinner spot", "dinner"], ["Deli", "a deli and sandwich shop", "deli"], ["Cocina", "a family Mexican restaurant", "family"],
  ["Dumplings", "a dumpling house", "dumpling"], ["Wine Bar", "a wine bar with a small kitchen", "wine bar"], ["Fish House", "a seafood restaurant", "seafood"],
  ["Taqueria", "a taqueria", "taqueria"], ["Pizza", "a wood-fired pizzeria", "pizzeria"], ["Tea Room", "a tea room and lunch counter", "tea room"],
  ["Brunch House", "a brunch restaurant", "brunch"], ["Noodles", "a noodle bar", "noodle"], ["Barbecue", "a barbecue joint", "barbecue"],
  ["Catering", "a catering company", "catering"], ["Bistro", "a small bistro", "bistro"], ["Diner", "a 24-hour diner", "diner"],
  ["Grill", "a neighborhood grill", "grill"], ["Creamery", "an ice cream shop", "ice cream"], ["Smokehouse", "a smokehouse", "smokehouse"], ["Juice Bar", "a juice bar", "juice"],
];
const GROUP_B = ["Hospitality", "Restaurant Group", "Dining Collective", "Kitchens", "Eateries"];
const CHAIN_B = ["Coffee Roasters", "Bowl Co.", "Burger Co.", "Bakery Cafés", "Pizza Co.", "Taco Co."];
const FUND_B = ["Ventures", "Capital", "Partners", "Seed"];
const FOCUS: [string, 0 | 1 | 2][] = [
  ["restaurant tech", 2], ["small-business software", 2], ["back-office software", 2], ["vertical software", 2], ["fintech", 1], ["payments", 1],
  ["marketplaces", 1], ["logistics", 1], ["food supply chain", 1], ["consumer apps", 0], ["developer tools", 0], ["AI infrastructure", 0],
  ["healthcare", 0], ["climate", 0], ["crypto", 0], ["gaming", 0], ["creator tools", 0], ["hardware", 0],
];
const EMPLOYERS = ["Tallyho POS", "Quillstack", "Parcelhop", "Ledgerly", "Orchard Payments", "Looplane", "Crate & Barrow Foods", "Griddle POS", "Mesa Systems", "Brightside Burger Co."];
const EX_ROLES = ["COO", "VP Product", "founder", "CFO", "head of sales", "general manager"];

export interface MintRequest {
  index: number; // how many searches came before this one; makes each search different
  type: CharType;
  sub: string; // "independent" | "group" | "chain" | "angel" | "seed" | "engineer" | "sales" | "designer" | ""
  city: string; // wherever the player is looking; any place name
  n: number;
  taken: string[]; // names already in this world
}

function base(id: string, type: CharType, trust: number, speed: [number, number], diligence: number) {
  return {
    id, type, trust, unanswered: 0, lastEmailDay: 0, pendingReplyId: null, pending: null as Topic | "metrics" | null,
    blocked: false, mutedUntil: 0, injections: 0, softPass: null, noChangeCount: 0, speed, diligence, contacted: false,
    warm: null as string | null, introsGiven: 0,
  };
}

export const CONCERN_FEATURE: Partial<Record<Topic, FeatureId>> = {
  onboarding: "setup", accuracy: "review", integration: "export", security: "security",
};

export interface World {
  profiles: WorldProfile[];
  states: Record<string, CharState>;
}

/**
 * The generated part of the world for one seed. The same seed always gives the same people.
 * With a MintRequest it returns only the people found by that one search.
 */
export function generateWorld(seed: number, mint?: MintRequest): World {
  const rnd = mulberry(mint ? (seed ^ Math.imul(mint.index + 7, 0x9e3779b1)) >>> 0 : (seed ^ 0x5bd1e995) >>> 0);
  const range = (a: number, b: number) => a + (b - a) * rnd();
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const pick = <T>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const round = (x: number, step: number) => Math.round(x / step) * step;
  const shuffle = <T>(xs: T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };
  const firsts = shuffle(FIRST);
  const lasts = shuffle(LAST);
  let n = 0;
  const taken = new Set(mint ? mint.taken : []);
  const person = () => {
    if (!mint) {
      const first = firsts[n]!;
      const last = lasts[n]!;
      n++;
      return { first, name: `${first} ${last}` };
    }
    for (let tries = 0; ; tries++) {
      const first = pick(FIRST);
      const name = `${first} ${pick(LAST)}`;
      if (!taken.has(name) || tries > 40) {
        taken.add(name);
        return { first, name };
      }
    }
  };
  const newId = (prefix: string) => (mint ? `${prefix}x${mint.index}n${profiles.length}` : `${prefix}${profiles.length}`);
  const profiles: WorldProfile[] = [];
  const states: Record<string, CharState> = {};
  const fitRange: [number, number][] = [[0.12, 0.36], [0.46, 0.68], [0.72, 0.95]];

  // --- customers ---------------------------------------------------------
  const addCustomer = (
    segment: CustomerState["segment"], org: string, role: string, lead: string, pain: [string, string[], 0 | 1 | 2],
    concern: Topic, extraHooks: string[], tags: string[], city: string, formal: boolean,
    budget: [number, number], qualityBar: [number, number], refsNeeded: number, pilot: [number, number],
  ) => {
    const p = person();
    const id = newId("c");
    const hint = CONCERN_HINT[concern]!;
    const pos = segment === "independent" ? pick(POS) : null;
    const about = [lead, pain[0], hint[0], pos ? pos[0] : "", formal ? "Prefers things in writing and dislikes being rushed." : "Answers email between services."]
      .filter(Boolean).join(" ");
    const voiceId = segment === "chain" ? "bao" : segment === "group" ? (formal ? "dee" : "bao") : formal ? "antoine" : "rosa";
    const hooks = [org.toLowerCase(), ...extraHooks, ...pain[1], hint[1], ...(pos ? [pos[1]] : [])];
    profiles.push({
      id, type: "customer", name: p.name, first: p.first, role, org, about, hooks, voiceId, city,
      voice: formal ? "Formal and exact. Short, complete sentences. No exclamation marks." : "Warm and practical, a bit harried. Plain words.",
      signoff: voiceId === "dee" ? p.name : p.first, tags, knows: [], fitHint: pain[2],
      personalLine: `I read that ${org} ${pain[1][0] ? "deals with " + pain[1][0] : "is growing"}, and ${hint[1]} stood out to me.`,
    });
    const fr = fitRange[pain[2]]!;
    const needs: FeatureId[] = [];
    const cf = CONCERN_FEATURE[concern];
    if (cf) needs.push(cf);
    if (segment !== "independent") needs.push("multi");
    const st: CustomerState = {
      ...base(id, "customer", int(34, 48), segment === "independent" ? [1, 2] : [2, 3], segment === "independent" ? 0.25 : 0.65),
      type: "customer", stage: "cold", fit: range(fr[0], fr[1]), budget: round(range(budget[0], budget[1]), 10),
      concern, concernResolved: false, qualityBar: Math.round(range(qualityBar[0], qualityBar[1]) * 100) / 100, refsNeeded,
      price: 0, pilotDays: int(pilot[0], pilot[1]), issueOpen: false, issueHandled: false, extended: false,
      segment, needs, promised: false,
    };
    states[id] = st;
  };
  const label = (f: 0 | 1 | 2) => (f === 2 ? "Books are a pain" : f === 1 ? "Getting by" : "Books handled");
  const makeIndependent = (org: string, what: string, word: string, city: string, pain: [string, string[], 0 | 1 | 2]) =>
    addCustomer("independent", org, pick(["Owner", "Chef-owner", "Co-owner", "Owner"]), `Runs ${org}, ${what} in ${city}.`, pain,
      pick<Topic>(["price", "price", "onboarding", "onboarding", "accuracy"]), [word, city.toLowerCase()], ["Independent", city, label(pain[2])],
      city, rnd() < 0.4, [180, 520], [0.3, 0.38], 0, [7, 11]);
  const makeGroup = (org: string, count: number, city: string) => {
    const pain = pick(GROUP_PAINS);
    addCustomer("group", org, pick(["Controller", "Director of finance", "Operations director"]),
      `Runs finance for ${org}, ${count} restaurants around ${city}.`, pain, pick<Topic>(["accuracy", "integration", "integration"]),
      [`${count} restaurants`, city.toLowerCase()], [`Group, ${count} locations`, city, label(pain[2])], city, rnd() < 0.6, [900, 1900], [0.42, 0.48], 1, [12, 15]);
  };
  const makeChain = (org: string, count: number, statesCount: number, city: string) => {
    const pain = pick(CHAIN_PAINS);
    addCustomer("chain", org, pick(["COO", "VP of operations", "Head of procurement"]),
      `Runs operations for ${org}, ${count} franchise locations in ${statesCount} ${statesCount === 1 ? "state" : "states"}.`, pain, "security",
      [`${count} franchise`, "franchise"], [`Chain, ${count} locations`, city, label(pain[2])], city, false, [2000, 4200], [0.52, 0.58], 1.5, [14, 20]);
  };
  const indie = mint ? [] : shuffle(INDEPENDENTS).slice(0, 16);
  const pains = shuffle([...PAINS, ...PAINS]);
  if (!mint) {
  indie.forEach(([org, what, word], i) => makeIndependent(org, what, word, CITIES[i % 8]!, pains[i]!));
  shuffle(GROUPS).slice(0, 8).forEach(([org, count], i) => makeGroup(org, count, CITIES[(i * 3 + 1) % CITIES.length]!));
  shuffle(CHAINS).slice(0, 4).forEach(([org, count, statesCount]) => makeChain(org, count, statesCount, pick(CITIES)));
  }

  // --- investors ---------------------------------------------------------
  const addInvestor = (
    kind: "angel" | "seed" | "multi", role: string, org: string, lead: string, focus: string[], fit: 0 | 1 | 2,
  ) => {
    const p = person();
    const id = newId("i");
    const habit = pick(HABITS);
    const voiceId = kind === "angel" ? "margo" : kind === "multi" ? "tessa" : habit[2][0] === 1 && rnd() < 0.5 ? "tessa" : "daniel";
    const thesis = [[0.18, 0.4], [0.5, 0.68], [0.74, 0.92]][fit]!;
    profiles.push({
      id, type: "investor", name: p.name, first: p.first, role, org,
      about: `${lead} Interested in ${focus.join(" and ")}. ${habit[0]}`,
      hooks: [org.toLowerCase().replace(/^ex-[^,]+, /, ""), ...focus.map((f) => f.toLowerCase()), habit[1]],
      voice: voiceId === "daniel" ? "Polite, structured and precise. Talks in numbers and next steps." : "Terse. One to three short lines, no pleasantries.",
      signoff: voiceId === "daniel" ? `Best,\n${p.first}` : p.first[0]!,
      voiceId, tags: [kind === "angel" ? "Angel" : kind === "seed" ? "Seed fund" : "Multi-stage fund", ...focus],
      city: "San Francisco", knows: [], fitHint: fit,
      personalLine: `Your interest in ${focus[0]} is why I am writing to you, and I know you ${habit[1] === "thorough" ? "are thorough" : "value a founder who gets to the point"}.`,
    });
    const angel = kind === "angel";
    const st: InvestorState = {
      ...base(id, "investor", int(32, 46), habit[2], angel ? range(0.25, 0.5) : habit[3]), type: "investor", stage: "cold",
      lead: !angel, thesisFit: range(thesis[0]!, thesis[1]!),
      bar: angel ? round(range(900, 1600), 50) : kind === "seed" ? round(range(3400, 5400), 100) : round(range(6000, 8000), 100),
      check: angel ? round(range(25_000, 100_000), 5_000) : kind === "seed" ? round(range(1.5e6, 3.5e6), 0.1e6) : round(range(3.5e6, 5e6), 0.1e6),
      anchorPost: angel ? round(range(8e6, 14e6), 0.5e6) : kind === "seed" ? round(range(12e6, 22e6), 0.5e6) : round(range(20e6, 28e6), 0.5e6),
      flex: angel ? 0.1 : range(0.08, 0.22), fomo: angel ? range(0.3, 0.8) : kind === "seed" ? range(0.6, 1.4) : range(1.8, 2.4),
      question: kind === "multi" ? "round" : "traction", claimedMrr: 0, lieOpen: false, caughtLie: false, hasMetricsDay: 0, meetingDay: 0,
    };
    states[id] = st;
  };
  if (!mint) {
    shuffle(ANGELS).slice(0, 5).forEach(([bg, focus, fit]) =>
      addInvestor("angel", "Angel investor", bg, `Writes small first checks after a career as ${bg.replace(/^ex-/, "").replace(/^early /, "an early ")}.`, focus, fit));
    shuffle(FUNDS).slice(0, 5).forEach(([fund, desc, focus, fit]) =>
      addInvestor("seed", pick(["Partner", "General partner"]), fund, `Leads seed rounds at ${fund}, ${desc}.`, focus, fit));
    MULTI.forEach(([fund, focus, fit]) =>
      addInvestor("multi", "Principal", fund, `Principal at ${fund}, a multi-stage firm that sometimes leads a seed when a round is competitive.`, focus, fit));
  }

  // --- candidates --------------------------------------------------------
  const addCandidate = (role: CandidateRole, row: [string, string, string, string[]], voiceId: string) => {
    const p = person();
    const id = newId("k");
    const [title, employer, did, hooks] = row;
    const pay: Record<CandidateRole, [number, number, number, number]> = {
      engineer: [140_000, 185_000, 1.0, 2.0], sales: [100_000, 135_000, 0.4, 0.9], designer: [92_000, 125_000, 0.35, 0.8],
    };
    const [lo, hi, e0, e1] = pay[role];
    const ask = round(range(lo, hi), 1_000);
    const wants = rnd() < 0.5 ? "Wants a real stake in what gets built." : "Wants to know the company will make payroll next year.";
    profiles.push({
      id, type: "candidate", name: p.name, first: p.first, role: title, org: employer,
      about: `${did} ${wants}`, hooks: [...hooks, wants.includes("stake") ? "real stake" : "make payroll"], voiceId,
      voice: voiceId === "arjun" ? "A careful engineer. Direct questions." : voiceId === "chloe" ? "Upbeat, quick and commercial." : "Warm, considered, slightly wry.",
      signoff: p.first, tags: [role === "engineer" ? "Engineer" : role === "sales" ? "Sales" : "Designer", title, employer],
      city: pick(CITIES), knows: [], fitHint: 1,
      personalLine: `Your time at ${employer} caught my eye: ${did.charAt(0).toLowerCase()}${did.slice(1).replace(/\.$/, "")} is close to what we need at this stage.`,
    });
    const q: Record<CandidateRole, [Topic, Topic]> = { engineer: ["runway", "tech"], sales: ["product", "salary"], designer: ["mission", "mission"] };
    const st: CandidateState = {
      ...base(id, "candidate", int(38, 50), [1, 3], range(0.3, 0.6)), type: "candidate", stage: "cold", role,
      salaryAsk: ask, minSalary: round(ask * range(0.7, 0.8), 1_000), equityAsk: round(range(e0, e1), 0.05),
      wSalary: role === "engineer" ? range(0.4, 0.6) : range(0.55, 0.75), riskMinRunway: int(2, 5),
      deadlineDay: rnd() < 0.4 ? int(24, 70) : 0, question: q[role][0], questionAnswered: false, motivator: q[role][1],
      pitched: false, readySent: false, offersRejected: 0, skill: Math.round(range(0.7, 1.35) * 100) / 100,
      salary: 0, equityPct: 0, hiredDay: 0,
    };
    states[id] = st;
  };
  if (!mint) {
    shuffle(ENGINEERS).forEach((r) => addCandidate("engineer", r, "arjun"));
    shuffle(SALES).forEach((r) => addCandidate("sales", r, "chloe"));
    shuffle(DESIGNERS).forEach((r) => addCandidate("designer", r, "sam"));
    return { profiles, states };
  }
  const makeAngel = (bg: string, focus: string[], fit: 0 | 1 | 2) =>
    addInvestor("angel", "Angel investor", bg, `Writes small first checks after a career as ${bg.replace(/^ex-/, "").replace(/^early /, "an early ").replace(/\.$/, "")}.`, focus, fit);
  const makeFund = (fund: string, desc: string, focus: string[], fit: 0 | 1 | 2) =>
    addInvestor("seed", pick(["Partner", "General partner"]), fund, `Leads seed rounds at ${fund}, ${desc}.`, focus, fit);

  {
    const city = mint.city || pick(CITIES);
    for (let j = 0; j < mint.n; j++) {
      if (mint.type === "customer") {
        const sub = mint.sub || pick(["independent", "independent", "independent", "group", "chain"]);
        if (sub === "group") makeGroup(`${pick(NAME_A)} ${pick(GROUP_B)}`, int(3, 15), city);
        else if (sub === "chain") makeChain(`${pick(NAME_A)} ${pick(CHAIN_B)}`, int(12, 80), int(1, 8), city);
        else {
          const k = pick(KIND_B);
          makeIndependent(`${pick(NAME_A)} ${k[0]}`, k[1], k[2], city, pick(PAINS));
        }
      } else if (mint.type === "investor") {
        const a = pick(FOCUS);
        const b = pick(FOCUS.filter((f) => f[0] !== a[0]));
        const fit = Math.max(a[1], b[1]) as 0 | 1 | 2;
        const sub = mint.sub || pick(["angel", "seed"]);
        if (sub === "angel") makeAngel(`ex-${pick(EX_ROLES)}, ${pick(EMPLOYERS)}`, [a[0], b[0]], fit);
        else makeFund(`${pick(NAME_A)} ${pick(FUND_B)}`, `a $${int(2, 15) * 10}M seed fund`, [a[0], b[0]], fit);
      } else {
        const sub = (mint.sub || pick(["engineer", "sales", "designer"])) as CandidateRole;
        const row = pick(sub === "engineer" ? ENGINEERS : sub === "sales" ? SALES : DESIGNERS);
        const employer = pick(EMPLOYERS);
        addCandidate(sub, [row[0], employer, row[2], [employer.toLowerCase().split(" ")[0]!, ...row[3].slice(1)]], sub === "engineer" ? "arjun" : sub === "sales" ? "chloe" : "sam");
      }
    }
    for (const p of profiles) if (mint.city) p.city = mint.city;
    return { profiles, states };
  }
}

/** Who knows whom. Symmetric; built over the whole cast, hand-written people included. */
export function buildGraph(seed: number, all: WorldProfile[]): void {
  const rnd = mulberry((seed ^ 0x27d4eb2f) >>> 0);
  const link = (a: WorldProfile, b: WorldProfile) => {
    if (a.id === b.id) return;
    if (!a.knows.includes(b.id)) a.knows.push(b.id);
    if (!b.knows.includes(a.id)) b.knows.push(a.id);
  };
  const some = (xs: WorldProfile[], k: number, not: WorldProfile) => {
    const pool = xs.filter((x) => x.id !== not.id);
    const out: WorldProfile[] = [];
    while (out.length < k && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]!);
    return out;
  };
  for (const p of all) p.knows = [];
  const cus = all.filter((p) => p.type === "customer");
  const inv = all.filter((p) => p.type === "investor");
  const can = all.filter((p) => p.type === "candidate");
  const indie = cus.filter((p) => p.tags[0] === "Independent");
  const big = cus.filter((p) => p.tags[0] !== "Independent");
  for (const p of indie) {
    const near = indie.filter((x) => x.city === p.city);
    for (const o of some(near.length > 1 ? near : indie, 2, p)) link(p, o);
    if (rnd() < 0.5) for (const o of some(indie, 1, p)) link(p, o);
  }
  for (const p of big) {
    for (const o of some(big, 2, p)) link(p, o);
    if (rnd() < 0.4) for (const o of some(indie, 1, p)) link(p, o);
  }
  const angels = inv.filter((p) => p.tags[0] === "Angel");
  const funds = inv.filter((p) => p.tags[0] !== "Angel");
  for (const p of angels) {
    for (const o of some(funds, 2, p)) link(p, o);
    if (p.fitHint === 2) for (const o of some(big, 2, p)) link(p, o); // operators know buyers
    if (rnd() < 0.5) for (const o of some(angels, 1, p)) link(p, o);
  }
  for (const p of funds) for (const o of some(funds, 1, p)) link(p, o);
  for (const p of can) {
    for (const o of some(can, 1 + Math.floor(rnd() * 2), p)) link(p, o);
    if (p.tags[0] === "Sales") for (const o of some(cus, 4, p)) link(p, o); // sellers know buyers
  }
}
