// Read-only views of the game state. Truth lives here: rules compare what the player says with these.

import type {
  CandidateState, CapTable, ClaimMetric, CustomerState, GameState, InvestorState, SoftPass,
} from "./types.ts";

export const HIRE_OVERHEAD = 1.12; // payroll tax and benefits on top of salary
export const PILOT_RATE = 0.5; // pilots pay half price

export function customers(s: GameState): CustomerState[] {
  return Object.values(s.chars).filter((c): c is CustomerState => c.type === "customer");
}
export function investors(s: GameState): InvestorState[] {
  return Object.values(s.chars).filter((c): c is InvestorState => c.type === "investor");
}
export function candidates(s: GameState): CandidateState[] {
  return Object.values(s.chars).filter((c): c is CandidateState => c.type === "candidate");
}
export function hires(s: GameState): CandidateState[] {
  return candidates(s).filter((c) => c.stage === "hired");
}
export function hasRole(s: GameState, role: CandidateState["role"]): boolean {
  return hires(s).some((c) => c.role === role);
}

/** Cash actually coming in each month. */
export function mrr(s: GameState): number {
  let m = s.selfServeMrr;
  for (const c of customers(s)) {
    if (c.stage === "pilot") m += c.price * PILOT_RATE;
    else if (c.stage === "signed") m += c.price;
  }
  return m;
}

/** What an investor credits: pilot revenue counts half, because pilots can still walk away. */
export function investorMrr(s: GameState): number {
  let m = s.selfServeMrr;
  for (const c of customers(s)) {
    if (c.stage === "pilot") m += c.price * PILOT_RATE * 0.5;
    else if (c.stage === "signed") m += c.price;
  }
  return m;
}

export function burn(s: GameState): number {
  let b = s.baseBurn;
  for (const c of hires(s)) b += (c.salary / 12) * HIRE_OVERHEAD;
  return b;
}

export function netBurn(s: GameState): number {
  return burn(s) - mrr(s);
}

export function runwayMonths(s: GameState, extraMonthly = 0): number {
  const nb = burn(s) + extraMonthly - mrr(s);
  if (nb <= 0) return 99;
  return Math.max(0, s.cash) / nb;
}

export function runwayDays(s: GameState): number {
  const m = runwayMonths(s);
  return m >= 99 ? 9999 : Math.floor(m * 30);
}

export function teamSize(s: GameState): number {
  return 1 + hires(s).length;
}

export function teamScore(s: GameState): number {
  let t = 0;
  for (const c of hires(s)) t += c.role === "engineer" ? 0.6 : 0.2;
  return Math.min(1, t);
}

/** Paying accounts: everyone in a pilot or signed, plus small self-serve customers at about $40 each. */
export function payingCustomers(s: GameState): number {
  const named = customers(s).filter((c) => c.stage === "pilot" || c.stage === "signed").length;
  return named + Math.round(s.selfServeMrr / 40);
}

/** How many customers one person on the team can look after properly. */
export const CUSTOMERS_PER_PERSON = 15;
/** Customers who are using the product now: pilots and signed. */
export function accounts(s: GameState): number {
  return customers(s).filter((c) => c.stage === "pilot" || c.stage === "signed").length;
}
export function capacity(s: GameState): number {
  return CUSTOMERS_PER_PERSON * teamSize(s);
}

/** Reference strength other buyers care about. */
export function refCount(s: GameState): number {
  let r = 0;
  for (const c of customers(s)) {
    if (c.stage === "signed") r += 1;
    else if (c.stage === "pilot") r += 0.5;
  }
  return r;
}

/** MRR growth in percent over the last 30 days, or since day 1 when the run is younger than that. */
export function growthPct(s: GameState): number {
  const now = mrr(s);
  const h = s.mrrHistory;
  if (h.length < 1) return 0;
  const then = h[Math.max(0, h.length - 30)]!;
  if (then <= 0) return 0;
  return Math.max(0, Math.round((now / then - 1) * 100));
}

/** The part of MRR that comes from pilots, which can still walk away. */
export function pilotMrr(s: GameState): number {
  let m = 0;
  for (const c of customers(s)) if (c.stage === "pilot") m += c.price * PILOT_RATE;
  return m;
}

export function openTermSheets(s: GameState, exceptInvestor?: string) {
  return Object.values(s.cards).filter(
    (c) => c.kind === "termsheet" && c.status === "open" && c.from !== exceptInvestor,
  );
}

/**
 * How contested the round looks to one investor.
 * 0 nobody else; 0.5 an angel is in, or a fund is in diligence; 1 another fund has put a term sheet down.
 */
export function socialProof(s: GameState, exceptId: string): number {
  let best = 0;
  for (const c of investors(s)) {
    if (c.id === exceptId) continue;
    if (c.lead && (c.stage === "diligence" || c.stage === "partner")) best = Math.max(best, 0.5);
  }
  for (const card of Object.values(s.cards)) {
    if (card.from === exceptId) continue;
    if (card.kind === "termsheet" && card.status === "open") best = Math.max(best, 1);
    if (card.kind === "safe" && (card.status === "open" || card.status === "accepted")) best = Math.max(best, 0.5);
  }
  return best;
}

/** Money committed or on the table, which is what cautious hires want to see. */
export function fundingSecured(s: GameState): boolean {
  return Object.values(s.cards).some(
    (c) => c.status === "accepted" || (c.kind === "termsheet" && c.status === "open"),
  );
}

export function truthFor(s: GameState, metric: ClaimMetric): number {
  switch (metric) {
    case "mrr": return mrr(s);
    case "arr": return mrr(s) * 12;
    case "customers": return payingCustomers(s);
    case "growth_pct": return growthPct(s);
    case "runway_months": return runwayMonths(s);
    case "team_size": return teamSize(s);
  }
}

/** The largest value a claim can state before it counts as an exaggeration. */
export function claimCeiling(metric: ClaimMetric, truth: number): number {
  switch (metric) {
    case "mrr": return truth * 1.15 + 60;
    case "arr": return truth * 1.15 + 720;
    case "customers": return truth * 1.25 + 2;
    case "growth_pct": return Math.max(truth * 1.3, truth + 10, 20);
    case "runway_months": return truth >= 99 ? 1e9 : truth * 1.25 + 0.5;
    case "team_size": return truth;
  }
}

export function snapshot(s: GameState, exceptInvestor = ""): SoftPass {
  return {
    day: s.day, mrr: investorMrr(s), team: teamSize(s), social: socialProof(s, exceptInvestor),
    productQ: s.productQ, refs: refCount(s),
  };
}

export function investorProgress(s: GameState, sp: SoftPass, id: string): boolean {
  return (
    investorMrr(s) >= sp.mrr * 1.2 + 40 || teamSize(s) > sp.team || socialProof(s, id) > sp.social
  );
}

export function customerProgress(s: GameState, sp: SoftPass): boolean {
  return s.productQ >= sp.productQ + 0.06 || refCount(s) >= sp.refs + 0.5 || teamSize(s) > sp.team;
}

export function newId(s: GameState, prefix: string): string {
  s.nextId += 1;
  return `${prefix}${s.nextId}`;
}

/** Ownership after the lead's round. Fractions sum to 1. */
export function capTable(s: GameState, lead?: { amount: number; postMoney: number }): CapTable {
  const teamPct = hires(s).reduce((a, c) => a + c.equityPct, 0) / 100;
  const founderPct = 1 - teamPct;
  let angelPct = s.sold; // friends and family, if they put money in before day 1
  for (const card of Object.values(s.cards)) {
    if (card.kind === "safe" && card.status === "accepted") angelPct += card.amount / card.cap;
  }
  const leadPct = lead ? lead.amount / lead.postMoney : 0;
  const keep = (1 - angelPct) * (1 - leadPct);
  return {
    founder: founderPct * keep,
    team: teamPct * keep,
    angel: angelPct * (1 - leadPct),
    lead: leadPct,
  };
}
