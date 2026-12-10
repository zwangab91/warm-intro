// The world's people. Nobody here is written in advance: every person is generated from the
// market the company sells into (market.ts), either when a run starts or at the moment the player
// goes looking for someone new. All invented. Public profiles carry real signals about fit; the
// numbers behind them are set here, by rule, and stay hidden.

import type { Market, Pain } from "./market.ts";
import type {
  CandidateRole, CandidateState, CharState, CharType, CustomerState, FeatureId, InvestorState, Topic,
} from "./types.ts";

export type PersonKind = "small" | "mid" | "large" | "angel" | "seed" | "multi" | "engineer" | "sales" | "designer";

export interface WorldProfile {
  id: string;
  type: CharType;
  kind: PersonKind;
  name: string;
  first: string;
  role: string;
  org: string;
  about: string;
  hooks: string[];
  voice: string;
  signoff: string;
  voiceId: string; // which writing voice their scripted replies use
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
const NAME_A = ["Iron Kettle", "Salt Fork", "Lemon Verbena", "Old Mill", "Tin Roof", "Green Lantern", "Pine & Poppy", "Second Story", "Lucky Hen", "Stone Oven", "River Wren", "Olive Branch", "Painted Gate", "Driftwood", "Honeycomb", "Black Sesame", "Camellia", "Cedar Plank", "Marrow & Rye", "Quiet Fox", "Tall Fennel", "North Star", "Amber Lantern", "Silver Spoon", "Wild Plum", "Copper Pot", "Little Owl", "Sweet Basil", "Rosewater", "Blue Heron", "Smoke & Salt", "Paper Crane", "Yellow Door", "Brick Lane", "Sea Glass", "Hazel", "Morning Glory", "Three Coins", "Red Poppy", "Midnight Sun"];
const FUND_B = ["Ventures", "Capital", "Partners", "Seed"];
const EX_ROLES = ["COO", "VP Product", "founder", "CFO", "head of sales", "general manager"];
const HABITS: [string, string, [number, number], number][] = [
  ["Answers founders within a day and says no quickly.", "says no quickly", [1, 2], 0.5],
  ["Slow to reply and thorough once engaged.", "thorough", [2, 4], 0.85],
  ["Likes to hear from a customer before a second conversation.", "hear from a customer", [1, 3], 0.7],
  ["Reads every update a founder sends, even after passing.", "every update", [1, 3], 0.6],
];

export interface MintRequest {
  index: number; // how many searches came before this one; makes each search different
  type: CharType;
  sub: string; // a PersonKind, or "" for any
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
  openers: string[]; // the three people who have already written when a run starts
}

/**
 * The people of one world. The same seed and market always give the same people.
 * With a MintRequest it returns only the people found by that one search.
 */
export function generateWorld(seed: number, market: Market, mint?: MintRequest): World {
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
    if (!mint && n < firsts.length) {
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
  const profiles: WorldProfile[] = [];
  const states: Record<string, CharState> = {};
  const newId = (prefix: string) => (mint ? `${prefix}x${mint.index}n${profiles.length}` : `${prefix}${profiles.length}`);
  const fitRange: [number, number][] = [[0.12, 0.36], [0.46, 0.68], [0.72, 0.95]];
  const composed = () => pick(NAME_A);

  // --- customers ---------------------------------------------------------
  const customer = (kind: "small" | "mid" | "large", city: string, given?: { org: string; what?: string; word?: string }) => {
    const p = person();
    const id = newId("c");
    const m = market[kind];
    const pain: Pain = pick(market.pains[kind]);
    const segment: CustomerState["segment"] = kind === "small" ? "independent" : kind === "mid" ? "group" : "chain";
    const concern: Topic = kind === "small" ? pick<Topic>(["price", "price", "onboarding", "onboarding", "accuracy"])
      : kind === "mid" ? pick<Topic>(["accuracy", "integration", "integration"]) : "security";
    const hint = market.hints[concern as keyof Market["hints"]];
    const formal = kind === "large" ? false : rnd() < (kind === "mid" ? 0.6 : 0.4);
    let org: string, lead: string, extra: string[], tag: string;
    if (kind === "small") {
      const k = given?.what ? null : pick(market.small.kinds);
      org = given?.org ?? `${composed()} ${k![0]}`;
      const what = given?.what ?? k![1];
      lead = `Runs ${org}, ${what} in ${city}.`;
      extra = [given?.word ?? k?.[2] ?? "", city.toLowerCase()];
      tag = market.small.label;
    } else {
      const big = market[kind];
      const count = kind === "mid" ? int(3, 15) : int(12, 80);
      org = given?.org ?? `${composed()} ${pick(big.suffixes)}`;
      lead = big.lead.replace("{org}", org).replace("{n}", String(count)).replace("{unit}", big.unit).replace("{city}", city);
      extra = [`${count} ${big.unit}`, city.toLowerCase()];
      tag = `${big.label}, ${count} ${big.unit}`;
    }
    const tool = kind === "small" ? pick(market.tools) : null;
    const about = [lead, pain[0], hint[0], tool ? tool[0] : "", formal ? "Prefers things in writing and dislikes being rushed." : "Answers email between other things."]
      .filter(Boolean).join(" ");
    const voiceId = kind === "large" ? "bao" : kind === "mid" ? (formal ? "dee" : "bao") : formal ? "antoine" : "rosa";
    profiles.push({
      id, type: "customer", kind, name: p.name, first: p.first, role: pick(m.roles), org, about, voiceId, city,
      hooks: [org.toLowerCase(), ...extra.filter(Boolean), ...pain[1], hint[1], ...(tool ? [tool[1]] : [])],
      voice: formal ? "Formal and exact. Short, complete sentences. No exclamation marks." : "Warm and practical, a bit harried. Plain words.",
      signoff: voiceId === "dee" ? p.name : p.first, tags: [tag, city, market.fitLabels[pain[2]]], knows: [], fitHint: pain[2],
      personalLine: `I read about ${org}${pain[1][0] ? " and " + pain[1][0] : ""}, and ${hint[1]} stood out to me.`,
    });
    const fr = fitRange[pain[2]]!;
    const needs: FeatureId[] = [];
    const cf = CONCERN_FEATURE[concern];
    if (cf) needs.push(cf);
    if (kind !== "small") needs.push("multi");
    const budget: [number, number] = kind === "small" ? [180, 520] : kind === "mid" ? [900, 1900] : [2000, 4200];
    const bar: [number, number] = kind === "small" ? [0.3, 0.38] : kind === "mid" ? [0.42, 0.48] : [0.52, 0.58];
    const pilot: [number, number] = kind === "small" ? [7, 11] : kind === "mid" ? [12, 15] : [14, 20];
    const st: CustomerState = {
      ...base(id, "customer", int(34, 48), kind === "small" ? [1, 2] : [2, 3], kind === "small" ? 0.25 : 0.65),
      type: "customer", stage: "cold", fit: range(fr[0], fr[1]), budget: round(range(budget[0], budget[1]), 10),
      concern, concernResolved: false, qualityBar: Math.round(range(bar[0], bar[1]) * 100) / 100,
      refsNeeded: kind === "small" ? 0 : kind === "mid" ? 1 : 1.5,
      price: 0, pilotDays: int(pilot[0], pilot[1]), issueOpen: false, issueHandled: false, extended: false,
      segment, needs, promised: false,
    };
    states[id] = st;
  };

  // --- investors ---------------------------------------------------------
  const focusFor = (fit: 0 | 1 | 2): string[] => {
    const at = (f: number) => market.focus.filter((x) => x[1] === f).map((x) => x[0]);
    const a = pick(at(fit).length ? at(fit) : market.focus.map((x) => x[0]));
    const rest = market.focus.filter((x) => x[1] <= fit && x[0] !== a).map((x) => x[0]);
    return [a, pick(rest.length ? rest : [a])].filter((v, i, xs) => xs.indexOf(v) === i);
  };
  const investor = (kind: "angel" | "seed" | "multi", fit: 0 | 1 | 2) => {
    const p = person();
    const id = newId("i");
    const habit = pick(HABITS);
    const focus = focusFor(fit);
    const angel = kind === "angel";
    const org = angel ? `ex-${pick(EX_ROLES)}, ${pick(market.employers)}` : `${composed()} ${pick(FUND_B)}`;
    const lead = angel ? `Writes small first checks after a career as ${org.replace(/^ex-/, "").replace(/\.$/, "")}.`
      : kind === "seed" ? `Leads seed rounds at ${org}, a $${int(2, 15) * 10}M fund.`
        : `Principal at ${org}, a multi-stage firm that sometimes leads a seed when a round is competitive.`;
    const voiceId = angel ? "margo" : kind === "multi" ? "tessa" : habit[2][0] === 1 && rnd() < 0.5 ? "tessa" : "daniel";
    const thesis = [[0.18, 0.4], [0.5, 0.68], [0.74, 0.92]][fit]!;
    profiles.push({
      id, type: "investor", kind, name: p.name, first: p.first, role: angel ? "Angel investor" : kind === "seed" ? pick(["Partner", "General partner"]) : "Principal", org,
      about: `${lead} Interested in ${focus.join(" and ")}. ${habit[0]}`,
      hooks: [org.toLowerCase().replace(/^ex-[^,]+, /, ""), ...focus.map((f) => f.toLowerCase()), habit[1]],
      voice: voiceId === "daniel" ? "Polite, structured and precise. Talks in numbers and next steps." : "Terse. One to three short lines, no pleasantries.",
      signoff: voiceId === "daniel" ? `Best,\n${p.first}` : p.first[0]!,
      voiceId, tags: [angel ? "Angel" : kind === "seed" ? "Seed fund" : "Multi-stage fund", ...focus],
      city: "San Francisco", knows: [], fitHint: fit,
      personalLine: `Your interest in ${focus[0]} is why I am writing to you, and I know you ${habit[1] === "thorough" ? "are thorough" : "value a founder who gets to the point"}.`,
    });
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

  // --- candidates --------------------------------------------------------
  const candidate = (role: CandidateRole, rowIndex?: number) => {
    const p = person();
    const id = newId("k");
    const rows = market.work[role];
    const [title, did, hooks] = rowIndex === undefined ? pick(rows) : rows[rowIndex % rows.length]!;
    const employer = pick([...market.employers, "Freelance"]);
    const voiceId = role === "engineer" ? "arjun" : role === "sales" ? "chloe" : "sam";
    const pay: Record<CandidateRole, [number, number, number, number]> = {
      engineer: [140_000, 185_000, 1.0, 2.0], sales: [100_000, 135_000, 0.4, 0.9], designer: [92_000, 125_000, 0.35, 0.8],
    };
    const [lo, hi, e0, e1] = pay[role];
    const ask = round(range(lo, hi), 1_000);
    const wants = rnd() < 0.5 ? "Wants a real stake in what gets built." : "Wants to know the company will make payroll next year.";
    profiles.push({
      id, type: "candidate", kind: role, name: p.name, first: p.first, role: title, org: employer,
      about: `${did} ${wants}`, hooks: [employer.toLowerCase().split(" ")[0]!, ...hooks, wants.includes("stake") ? "real stake" : "make payroll"], voiceId,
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

  if (mint) {
    const city = mint.city || pick(CITIES);
    for (let j = 0; j < mint.n; j++) {
      if (mint.type === "customer") {
        const sub = (["small", "mid", "large"].includes(mint.sub) ? mint.sub : pick(["small", "small", "small", "mid", "large"])) as "small" | "mid" | "large";
        customer(sub, city);
      } else if (mint.type === "investor") {
        investor(mint.sub === "angel" || mint.sub === "seed" ? mint.sub : pick(["angel", "seed"]), pick([0, 0, 1, 1, 2]) as 0 | 1 | 2);
      } else {
        candidate((["engineer", "sales", "designer"].includes(mint.sub) ? mint.sub : pick(["engineer", "sales", "designer"])) as CandidateRole);
      }
    }
    for (const p of profiles) if (mint.city) p.city = mint.city;
    return { profiles, states, openers: [] };
  }

  const named = shuffle(market.small.orgs);
  for (let i = 0; i < 16; i++) {
    const g = named[i];
    customer("small", CITIES[i % 8]!, g ? { org: g[0], what: g[1], word: g[2] } : undefined);
  }
  const mids = shuffle(market.mid.orgs);
  for (let i = 0; i < 8; i++) customer("mid", CITIES[(i * 3 + 1) % CITIES.length]!, mids[i] ? { org: mids[i]! } : undefined);
  const larges = shuffle(market.large.orgs);
  for (let i = 0; i < 4; i++) customer("large", pick(CITIES), larges[i] ? { org: larges[i]! } : undefined);
  for (const f of shuffle([2, 2, 1, 0, 0] as (0 | 1 | 2)[])) investor("angel", f);
  for (const f of shuffle([2, 2, 1, 0, 0] as (0 | 1 | 2)[])) investor("seed", f);
  for (const f of [1, 0] as (0 | 1 | 2)[]) investor("multi", f);
  for (let i = 0; i < 5; i++) candidate("engineer", i);
  for (let i = 0; i < 3; i++) candidate("sales", i);
  for (let i = 0; i < 3; i++) candidate("designer", i);

  // Three people have already heard of the company: a buyer with a real problem, an angel who likes
  // the space, and an engineer. Which three depends on the seed.
  const firstOf = (test: (p: WorldProfile) => boolean) => profiles.find(test)?.id;
  const openers = [
    firstOf((p) => p.kind === "small" && p.fitHint === 2) ?? firstOf((p) => p.kind === "small"),
    firstOf((p) => p.kind === "angel" && p.fitHint === 2) ?? firstOf((p) => p.kind === "angel"),
    firstOf((p) => p.kind === "engineer"),
  ].filter((x): x is string => !!x);
  return { profiles, states, openers };
}

/** Who knows whom. Symmetric; built over the whole starting cast. */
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
  const indie = cus.filter((p) => p.kind === "small");
  const big = cus.filter((p) => p.kind !== "small");
  for (const p of indie) {
    const near = indie.filter((x) => x.city === p.city);
    for (const o of some(near.length > 1 ? near : indie, 2, p)) link(p, o);
    if (rnd() < 0.5) for (const o of some(indie, 1, p)) link(p, o);
  }
  for (const p of big) {
    for (const o of some(big, 2, p)) link(p, o);
    if (rnd() < 0.4) for (const o of some(indie, 1, p)) link(p, o);
  }
  const angels = inv.filter((p) => p.kind === "angel");
  const funds = inv.filter((p) => p.kind !== "angel");
  for (const p of angels) {
    for (const o of some(funds, 2, p)) link(p, o);
    if (p.fitHint === 2) for (const o of some(big, 2, p)) link(p, o); // operators know buyers
    if (rnd() < 0.5) for (const o of some(angels, 1, p)) link(p, o);
  }
  for (const p of funds) for (const o of some(funds, 1, p)) link(p, o);
  for (const p of can) {
    for (const o of some(can, 1 + Math.floor(rnd() * 2), p)) link(p, o);
    if (p.kind === "sales") for (const o of some(cus, 4, p)) link(p, o); // sellers know buyers
  }
}
