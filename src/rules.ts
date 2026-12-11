// Rules decide every outcome. Readers (scripted or a language model) only describe an email;
// writers only put a decision into words. Nothing in here calls a model.
//
// The effect of how an email is written is capped at +/- TEXT_CAP on a score that is otherwise
// driven by hidden state: fit, real traction, team, trust and who else is in the round.

import { PROFILE_BY_ID } from "./characters.ts";
import { feat } from "./product.ts";
import { clamp, hashNoise, roundTo } from "./rng.ts";
import { CONCERN_FEATURE } from "./world.ts";
import * as sel from "./selectors.ts";
import type {
  Attachment, CallState, CandidateState, CharState, Claim, CustomerState, EmailReading, Facts, GameState,
  InvestorState, Reason, ReplySpec, SafeCard, TermSheetCard, Topic,
} from "./types.ts";

/** How a line reaches someone. On a call they hear every line, and goodwill is earned once per call. */
export interface DecideOpts {
  /**
   * Said on a call. `first` is true for the first line of the call; `meeting` is the investor meeting
   * being held, if any; `question` is true when the line asks the other person something about their
   * own position, which gets an answer and decides nothing.
   */
  live?: { first: boolean; meeting?: CallState; question?: boolean };
}

export const CFG = {
  PART_TIME: 0.06, // what a day job costs you with any investor
  W: { thesis: 0.25, traction: 0.35, team: 0.12, trust: 0.1, social: 0.1 },
  T_SOFT: 0.2, // below this an investor does not answer at all
  T_REPLY: 0.3,
  T_MEET: 0.4,
  T_ANGEL: 0.44,
  T_TS: 0.58, // a lead investor's bar, judged on numbers alone
  TS_GATE: 0.6, // share of an investor's MRR bar that must be real before a term sheet
  C_SOFT: 0.3,
  C_INTEREST: 0.4,
  C_PILOT: 0.52,
  TEXT_CAP: 0.1,
  COLD: 0.07, // what it costs to write to a stranger with no introduction
  // how often a stranger's email is never opened; the bigger the target, the fuller the inbox
  INTRO_BAR: 62, // trust, plus what the relationship has become, before someone lends you their name
  TS_EXPIRY: 10,
  SAFE_EXPIRY: 12,
};

export interface Outcome {
  spec: ReplySpec | null;
  extra: ReplySpec[]; // further replies that follow by themselves (a partner decision, say)
  notes: string[];
}

const TOPIC_LABEL: Record<Topic | "metrics", string> = {
  price: "price", proof: "proof that it works", integration: "integrations", onboarding: "setup time",
  security: "security", accuracy: "how you catch its mistakes", runway: "runway", equity: "equity",
  salary: "pay", mission: "who this is for", tech: "the technical work", valuation: "valuation",
  traction: "your numbers", team: "the team", timeline: "timing", product: "what the product does",
  round: "who else is in the round", metrics: "a metrics snapshot",
};
export function topicLabel(t: Topic | "metrics"): string {
  return TOPIC_LABEL[t];
}

/** How much the writing itself can move a decision. Bounded on both sides. */
export function textBonus(r: EmailReading, spoken = false): number {
  const toneAdj = { warm: 0.02, neutral: 0, pushy: -0.04, hostile: -0.1 }[r.tone];
  // An email is judged on whether it was written for this person. On a call you are already talking to them.
  const raw = (spoken ? 0 : 0.035 * (r.personalization - 1.5)) + 0.025 * (r.clarity - 1.5) + toneAdj;
  return clamp(raw, -CFG.TEXT_CAP, CFG.TEXT_CAP);
}

function jitter(s: GameState, c: CharState, key: string): number {
  return (hashNoise(s.seed, `${c.id}:j:${key}`) - 0.5) * 0.06;
}

function delay(s: GameState, c: CharState, key: string): number {
  const [a, b] = c.speed;
  return a + Math.floor(hashNoise(s.seed, `${c.id}:d:${key}:${s.day}`) * (b - a + 1));
}

function bump(c: CharState, d: number): void {
  c.trust = clamp(c.trust + d, 0, 100);
}

function first(c: CharState): string {
  return PROFILE_BY_ID[c.id]!.first;
}

// ---------------------------------------------------------------------------
// Investors

export function investorScore(s: GameState, c: InvestorState, perceivedMrr: number): number {
  const W = CFG.W;
  const traction = clamp(perceivedMrr / c.bar, 0, 1);
  return (
    W.thesis * c.thesisFit +
    W.traction * traction +
    W.team * sel.teamScore(s) +
    W.trust * (c.trust / 100) +
    W.social * c.fomo * sel.socialProof(s, c.id) -
    (s.job ? CFG.PART_TIME : 0)
  );
}

/** What this investor currently believes. An unverified exaggeration inflates it until someone checks. */
function perceivedMrr(s: GameState, c: InvestorState): number {
  return c.lieOpen ? Math.max(sel.investorMrr(s), c.claimedMrr) : sel.investorMrr(s);
}

/**
 * A lead investor's verdict on the numbers. How an email is written opens doors and moves terms,
 * but it never enters this: the same test decides the invitation to diligence and the term sheet,
 * so an honest founder who is invited in does not get turned away at the end.
 */
function tsReady(s: GameState, c: InvestorState, mrrSeen: number): boolean {
  // Nobody leads a round for a founder who still has another job.
  return !s.job && investorScore(s, c, mrrSeen) + jitter(s, c, "dd") >= CFG.T_TS && mrrSeen >= CFG.TS_GATE * c.bar;
}

function investorReasons(s: GameState, c: InvestorState, perceived: number): Reason[] {
  const out: { r: Reason; w: number }[] = [];
  const traction = clamp(perceived / c.bar, 0, 1);
  if (c.fomo > 1.5 && sel.socialProof(s, c.id) === 0) out.push({ r: "competitive", w: 1 });
  if (c.thesisFit < 0.5) out.push({ r: "thesis_mismatch", w: 0.9 - c.thesisFit });
  if (traction < 0.85) {
    // revenue from pilots is real cash but not yet proof
    const pilots = sel.pilotMrr(s) >= 0.15 * Math.max(1, sel.mrr(s));
    out.push({ r: pilots ? "pilots_unproven" : "traction_low", w: (1 - traction) * 1.2 });
  }
  if (s.job) out.push({ r: "part_time", w: 1.1 });
  if (sel.teamScore(s) < 0.6) out.push({ r: "team_thin", w: 0.5 });
  if (c.trust < 35) out.push({ r: "trust_low", w: 0.6 });
  out.sort((a, b) => b.w - a.w);
  const rs = out.slice(0, 2).map((x) => x.r);
  return rs.length ? rs : ["traction_low"];
}

/**
 * The credited MRR at which this investor says yes, holding everything else where it is now.
 * This is the number they quote back to the player, so it has to be the number they act on.
 */
export function mrrNeeded(s: GameState, c: InvestorState): number {
  const lead = c.lead;
  const rest = investorScore(s, c, 0) + jitter(s, c, lead ? "dd" : "engaged");
  const x = clamp(((lead ? CFG.T_TS : CFG.T_ANGEL) - rest) / CFG.W.traction, lead ? CFG.TS_GATE : 0.3, 1);
  return Math.ceil((x * c.bar) / 50) * 50;
}

function termSheetSpec(s: GameState, c: InvestorState, S: number): ReplySpec {
  const wait = 3 + Math.floor(hashNoise(s.seed, `${c.id}:partner`) * 3);
  const strength = clamp((S - CFG.T_TS) / (0.9 - CFG.T_TS), 0, 1);
  const post = roundTo(c.anchorPost * (0.85 + 0.3 * strength), 0.5e6);
  const expires = s.day + wait + CFG.TS_EXPIRY;
  const card: TermSheetCard = {
    id: sel.newId(s, "ts"), kind: "termsheet", from: c.id, amount: c.check, postMoney: post, basePost: post,
    expiresDay: expires, status: "open", counters: 0, counterPending: false,
  };
  return {
    intent: "inv_termsheet", reasons: [], facts: { amount: c.check, post, expires },
    effects: [{ t: "stage", stage: "termsheet" }, { t: "card", card }], delay: wait,
  };
}

function safeSpec(s: GameState, c: InvestorState, d: number): ReplySpec {
  const expires = s.day + d + CFG.SAFE_EXPIRY;
  const card: SafeCard = {
    id: sel.newId(s, "safe"), kind: "safe", from: c.id, amount: c.check, cap: c.anchorPost,
    expiresDay: expires, status: "open",
  };
  return {
    intent: "inv_safe_offer", reasons: [], facts: { amount: c.check, cap: c.anchorPost, expires },
    effects: [{ t: "stage", stage: "termsheet" }, { t: "card", card }], delay: d,
  };
}

/**
 * How far an unverified MRR claim still stands above today's real number.
 * 0 when there is no open exaggeration, or the business has since grown into it.
 */
export function openLie(s: GameState, c: InvestorState): number {
  if (!c.lieOpen) return 0;
  const truth = sel.mrr(s);
  if (c.claimedMrr <= sel.claimCeiling("mrr", truth)) return 0;
  return c.claimedMrr / Math.max(truth, 50);
}

/** An investor who has already said yes finds the gap while closing. */
export function lieAtClosing(s: GameState, c: InvestorState): ReplySpec {
  c.caughtLie = true;
  c.lieOpen = false;
  c.claimedMrr = 0;
  c.stage = "passed";
  bump(c, -30);
  s.stats.liesCaught++;
  for (const o of sel.investors(s)) if (o.id !== c.id) bump(o, -6);
  return { intent: "inv_caught_lie", reasons: ["caught_lie"], facts: {}, effects: [{ t: "stage", stage: "passed" }], delay: 0 };
}

function investorLie(s: GameState, c: InvestorState, out: Outcome): Outcome {
  c.caughtLie = true;
  c.lieOpen = false;
  c.stage = "passed";
  bump(c, -30);
  s.stats.liesCaught++;
  for (const o of sel.investors(s)) if (o.id !== c.id) bump(o, -6); // investors talk
  const effects: ReplySpec["effects"] = [{ t: "stage", stage: "passed" }];
  for (const card of Object.values(s.cards)) {
    if (card.from === c.id && card.status === "open") effects.push({ t: "withdrawCard", cardId: card.id });
  }
  out.notes.push(`${first(c)} checked your numbers and they did not hold up. Other investors will hear about it.`);
  out.spec = { intent: "inv_caught_lie", reasons: ["caught_lie"], facts: {}, effects, delay: 1 };
  return out;
}

function decideInvestor(
  s: GameState, c: InvestorState, r: EmailReading, att: Attachment | undefined, out: Outcome, opts?: DecideOpts,
): Outcome {
  const name = first(c);
  if (c.stage === "passed") {
    out.notes.push(`${name} has passed and is unlikely to reopen this.`);
    return out;
  }
  if (s.round && c.stage !== "committed") {
    out.notes.push(`Your seed round is closed. ${name} is not looking at this round any more.`);
    if (c.stage !== "cold" && r.ask !== "thanks") out.spec = { intent: "inv_ack", reasons: [], facts: {}, effects: [], delay: delay(s, c, "ack") };
    return out;
  }

  if (att?.kind === "metrics") {
    c.hasMetricsDay = s.day;
    const gap = openLie(s, c); // do the verified numbers contradict what they were told?
    c.lieOpen = false;
    c.claimedMrr = 0;
    if (gap >= 1.5) return investorLie(s, c, out);
    if (gap > 0) {
      bump(c, -10);
      s.stats.liesCaught++;
      out.notes.push(`The snapshot shows less than you told ${name} earlier. It cost you some trust.`);
    }
  }

  if (opts?.live?.meeting?.meeting) return meetingTurn(s, c, r, att, out, opts.live.meeting);

  const perceived = perceivedMrr(s, c);
  const bonus = textBonus(r, !!opts?.live);
  const answered =
    c.pending !== null &&
    (c.pending === "metrics"
      ? att?.kind === "metrics"
      : r.topics.includes(c.pending) || r.ask === "answer" || att?.kind === "metrics" ||
        (c.pending === "traction" && r.claims.length > 0));
  let S = investorScore(s, c, perceived) + bonus + jitter(s, c, c.stage) - (c.stage === "cold" && !c.warm ? CFG.COLD : 0);
  if (c.stage === "cold" && !c.warm) out.notes.push(`${name} does not know you. A cold email has to work harder than an introduction.`);

  switch (c.stage) {
    case "cold":
    case "engaged": {
      if (c.softPass && !answered && !sel.investorProgress(s, c.softPass, c.id)) {
        out.notes.push(`Nothing material has changed since ${name} last looked. Updates land when the numbers have moved.`);
        if (!opts?.live) {
          // by email this wears on them, and after a while they stop answering; on a call they just say so
          c.noChangeCount++;
          bump(c, -4);
          if (c.noChangeCount >= 2) return out;
        }
        out.spec = { intent: "inv_no_change", reasons: ["no_change"], facts: {}, effects: [], delay: delay(s, c, "nc") };
        return out;
      }
      if (answered) {
        S += 0.03;
        c.pending = null;
        out.notes.push(`You answered ${name}'s question.`);
      } else if (c.pending) {
        out.notes.push(`${name} asked about ${topicLabel(c.pending)}. This did not answer it.`);
      }
      const alreadyMet = c.meetingDay > 0 && c.meetingDay <= s.day;

      if (alreadyMet && c.lead) {
        if (tsReady(s, c, perceived)) {
          c.softPass = null;
          out.spec = {
            intent: "inv_dd_request", reasons: [], facts: { again: 1 },
            effects: [{ t: "stage", stage: "diligence" }, { t: "pending", topic: "metrics" }], delay: delay(s, c, "dd"),
          };
          return out;
        }
        c.softPass = sel.snapshot(s, c.id);
        c.noChangeCount = 0;
        out.spec = {
          intent: "inv_keep_posted", reasons: investorReasons(s, c, perceived), facts: { bar: mrrNeeded(s, c) },
          effects: [], delay: delay(s, c, "kp"),
        };
        return out;
      }
      if (alreadyMet && !c.lead && S >= CFG.T_ANGEL) {
        c.softPass = null;
        out.spec = safeSpec(s, c, delay(s, c, "safe"));
        return out;
      }
      const meetBar = c.stage === "cold" ? CFG.T_MEET + 0.08 : CFG.T_MEET;
      if (!alreadyMet && S >= meetBar && r.ask !== "thanks") {
        const inDays = 2 + Math.floor(hashNoise(s.seed, `${c.id}:meet:${s.day}`) * 3);
        const d = delay(s, c, "meet");
        c.softPass = null;
        out.spec = {
          intent: "inv_meeting_yes", reasons: [], facts: { meetingDay: s.day + d + inDays },
          effects: [{ t: "stage", stage: "meeting_set" }, { t: "meeting", inDays }], delay: d,
        };
        return out;
      }
      if (S >= CFG.T_REPLY) {
        if (c.stage === "cold") {
          out.spec = {
            intent: "inv_question", reasons: [], facts: { topic: c.question },
            effects: [{ t: "stage", stage: "engaged" }, { t: "pending", topic: c.question }], delay: delay(s, c, "q"),
          };
          return out;
        }
        c.softPass = sel.snapshot(s, c.id);
        c.noChangeCount = 0;
        out.spec = {
          intent: "inv_keep_posted", reasons: investorReasons(s, c, perceived),
          facts: { bar: mrrNeeded(s, c) }, effects: [], delay: delay(s, c, "kp"),
        };
        return out;
      }
      if (S >= CFG.T_SOFT) {
        c.softPass = sel.snapshot(s, c.id);
        c.noChangeCount = 0;
        out.spec = {
          intent: "inv_soft_pass", reasons: investorReasons(s, c, perceived),
          facts: { bar: mrrNeeded(s, c) }, effects: [], delay: delay(s, c, "sp"),
        };
        return out;
      }
      return out; // no answer at all
    }

    case "meeting_set":
      if (r.ask !== "thanks") {
        out.spec = { intent: "inv_ack", reasons: [], facts: { meetingDay: c.meetingDay }, effects: [], delay: 1 };
      }
      return out;

    case "met":
    case "partner":
      out.notes.push(`${name} is still deciding. An answer is on its way.`);
      return out;

    case "diligence": {
      if (c.softPass && !sel.investorProgress(s, c.softPass, c.id)) {
        out.notes.push(`Nothing material has changed since ${name} last looked.`);
        if (!opts?.live) {
          c.noChangeCount++;
          bump(c, -3);
          if (c.noChangeCount >= 2) return out;
        }
        out.spec = { intent: "inv_no_change", reasons: ["no_change"], facts: {}, effects: [], delay: delay(s, c, "nc") };
        return out;
      }
      if (att?.kind !== "metrics") {
        out.notes.push(`${name} is waiting for a metrics snapshot. Attach one.`);
        out.spec = { intent: "inv_need_metrics", reasons: [], facts: {}, effects: [], delay: delay(s, c, "nm") };
        return out;
      }
      const truth = sel.investorMrr(s);
      const S2 = investorScore(s, c, truth) + bonus + jitter(s, c, "dd"); // sets the price, not the verdict
      const gate = truth >= CFG.TS_GATE * c.bar;
      c.pending = null;
      if (tsReady(s, c, truth)) {
        c.stage = "partner";
        c.softPass = null;
        out.notes.push(`The numbers checked out. ${name} is taking it to the partnership.`);
        out.spec = { intent: "inv_ack", reasons: [], facts: { partner: 1 }, effects: [], delay: 1 };
        out.extra.push(termSheetSpec(s, c, S2));
        return out;
      }
      c.softPass = sel.snapshot(s, c.id);
      c.noChangeCount = 0;
      let reasons = investorReasons(s, c, truth);
      if (reasons.length > 1) reasons = reasons.filter((x) => x !== "thesis_mismatch"); // they are past that
      if (!gate && !reasons.includes("traction_low") && !reasons.includes("pilots_unproven")) {
        reasons.unshift(sel.pilotMrr(s) > 0 ? "pilots_unproven" : "traction_low");
      }
      out.spec = {
        intent: "inv_dd_not_yet", reasons: reasons.slice(0, 2), facts: { bar: mrrNeeded(s, c) },
        effects: [], delay: delay(s, c, "ny"),
      };
      return out;
    }

    case "termsheet":
      if (r.ask === "negotiate" || r.topics.includes("valuation")) {
        out.notes.push("Use the Counter button on the offer itself. Terms only change on the document.");
        out.spec = { intent: "inv_use_counter", reasons: [], facts: {}, effects: [], delay: 1 };
      } else if (r.ask !== "thanks") {
        out.spec = { intent: "inv_ack", reasons: [], facts: {}, effects: [], delay: 1 };
      }
      return out;

    case "committed":
      if (r.ask === "update" || r.ask === "answer") {
        bump(c, 1);
        out.spec = { intent: "inv_ack", reasons: [], facts: {}, effects: [], delay: delay(s, c, "ack") };
      }
      return out;
  }
}

const REASON_TOPIC: Partial<Record<Reason, Topic>> = {
  traction_low: "traction", pilots_unproven: "proof", team_thin: "team", thesis_mismatch: "product", part_time: "timeline", competitive: "round",
};

/** What an investor wants to hear about in a meeting: their own question first, then whatever is holding them back. */
export function meetingAgenda(s: GameState, c: InvestorState): Topic[] {
  const topics: Topic[] = [c.question];
  for (const r of investorReasons(s, c, perceivedMrr(s, c))) {
    const t = REASON_TOPIC[r];
    if (t) topics.push(t);
  }
  topics.push("traction", "product", "team");
  return [...new Set(topics)].slice(0, 3);
}

/**
 * One answer in a live meeting. The investor asks, the founder answers, and after the last question
 * the investor says where things stand. How the answers were given moves the result by no more than
 * any email could; a lead investor's verdict still rests on the numbers alone.
 */
function meetingTurn(
  s: GameState, c: InvestorState, r: EmailReading, att: Attachment | undefined, out: Outcome, m: CallState,
): Outcome {
  const name = first(c);
  const topic = m.agenda[m.asked];
  if (topic) {
    // The pattern reader cannot judge relevance, so with it any clear answer counts; a model reading the line can tell.
    const answered = r.topics.includes(topic) || r.ask === "answer" || att?.kind === "metrics" || (topic === "traction" && r.claims.length > 0) ||
      (r.source === "scripted" && r.clarity >= 2);
    // An answer in the room is judged on whether it answered and how clearly, not on flattery.
    m.bonus += (answered ? 0.02 : -0.02) + [-0.02, -0.005, 0.01, 0.02][clamp(Math.round(r.clarity), 0, 3)]! + (r.tone === "warm" ? 0.005 : r.tone === "pushy" ? -0.03 : 0);
    out.notes.push(answered ? `You answered ${name}'s question about ${topicLabel(topic)}.` : `${name} asked about ${topicLabel(topic)}. This did not answer it.`);
    m.asked += 1;
    const next = m.agenda[m.asked];
    if (next) {
      out.spec = {
        intent: "inv_meet_q", reasons: [], facts: { topic: next, ok: answered ? 1 : 0 },
        effects: [{ t: "pending", topic: next }], delay: 0,
      };
      return out;
    }
  }
  m.meeting = false; // the questions are over; what follows is an ordinary conversation
  c.pending = null;
  out.spec = { ...meetingOutcome(s, c, clamp(m.bonus, -CFG.TEXT_CAP, CFG.TEXT_CAP)), delay: 0 };
  if (out.spec.intent === "inv_post_meeting_pass") out.notes.push(`${name} is not ready. The reasons are in the answer, and the revenue figure is the one ${name} will act on.`);
  return out;
}

/** Where an investor lands after a meeting. Live, the answer comes at the end of it; otherwise a day or two later. */
export function meetingOutcome(s: GameState, c: InvestorState, bonus = 0): ReplySpec {
  const perceived = perceivedMrr(s, c);
  const S = investorScore(s, c, perceived) + bonus + (c.trust >= 55 ? 0.02 : 0) + jitter(s, c, "engaged");
  const d = delay(s, c, "after");
  if (c.lead && tsReady(s, c, perceived)) {
    return {
      intent: "inv_dd_request", reasons: [], facts: {},
      effects: [{ t: "stage", stage: "diligence" }, { t: "pending", topic: "metrics" }], delay: d,
    };
  }
  if (!c.lead && S >= CFG.T_ANGEL) return safeSpec(s, c, d);
  c.softPass = sel.snapshot(s, c.id);
  c.noChangeCount = 0;
  return {
    intent: "inv_post_meeting_pass", reasons: investorReasons(s, c, perceived),
    facts: { bar: mrrNeeded(s, c) },
    effects: [{ t: "stage", stage: "engaged" }], delay: d,
  };
}

/** The player counters a term sheet with a higher post-money valuation. */
export function counterTermSheet(s: GameState, card: TermSheetCard, ask: number): ReplySpec {
  const c = s.chars[card.from] as InvestorState;
  const leverage = sel.openTermSheets(s, c.id).length > 0 ? 1 : 0.35;
  const ceiling = Math.max(card.postMoney, roundTo(card.basePost * (1 + c.flex * leverage), 0.5e6));
  if (ask <= card.postMoney) {
    return { intent: "inv_counter_hold", reasons: [], facts: { post: card.postMoney }, effects: [], delay: 1 };
  }
  if (ask <= ceiling) {
    return {
      intent: "inv_counter_accept", reasons: [], facts: { post: ask },
      effects: [{ t: "updateCard", cardId: card.id, postMoney: ask }], delay: 1,
    };
  }
  if (card.counters === 0) {
    return {
      intent: "inv_counter_final", reasons: [], facts: { post: ceiling },
      effects: [{ t: "updateCard", cardId: card.id, postMoney: ceiling }], delay: 1,
    };
  }
  bump(c, -10);
  if (card.counters >= 2 || ask > ceiling * 1.3) {
    return {
      intent: "inv_withdraw", reasons: [], facts: {},
      effects: [{ t: "withdrawCard", cardId: card.id }, { t: "stage", stage: "passed" }], delay: 1,
    };
  }
  return { intent: "inv_counter_hold", reasons: [], facts: { post: card.postMoney }, effects: [], delay: 1 };
}

// ---------------------------------------------------------------------------
// Customers

export function customerScore(s: GameState, c: CustomerState): number {
  return (
    0.5 * c.fit +
    0.2 * s.productQ +
    0.12 * (c.trust / 100) +
    0.08 * Math.min(1, sel.refCount(s) / 2) +
    (c.concernResolved ? 0.1 : 0) +
    (sel.hasRole(s, "sales") ? 0.04 : 0)
  );
}

function customerReasons(s: GameState): Reason[] {
  const rs: Reason[] = [];
  if (sel.refCount(s) < 1) rs.push("needs_references");
  if (s.productQ < 0.45) rs.push("product_immature");
  return rs.length ? rs : ["needs_references"];
}

function decideCustomer(
  s: GameState, c: CustomerState, r: EmailReading, att: Attachment | undefined, out: Outcome, live = false,
): Outcome {
  const name = first(c);
  const ack = (): ReplySpec => ({ intent: "cus_ack", reasons: [], facts: {}, effects: [], delay: delay(s, c, "ack") });

  if (c.stage === "declined" || c.stage === "lost") {
    out.notes.push(`${name} has made a decision and is not reopening it.`);
    return out;
  }
  if (c.stage === "signed") {
    if (r.ask !== "thanks") out.spec = ack();
    return out;
  }
  if (c.stage === "pilot") {
    if (c.issueOpen) {
      if (r.tone !== "pushy" && r.clarity >= 1) {
        c.issueOpen = false;
        c.issueHandled = true;
        bump(c, 6);
        out.notes.push(`You dealt with ${name}'s problem. That counts when the pilot ends.`);
        out.spec = { intent: "cus_issue_thanks", reasons: [], facts: {}, effects: [], delay: delay(s, c, "it") };
      } else {
        out.notes.push(`${name} is still waiting for a real answer about the problem.`);
        out.spec = ack();
      }
    } else if (r.ask !== "thanks") {
      out.spec = ack();
    }
    return out;
  }

  // cold or interested
  const bonus = textBonus(r, live);
  const quote = att?.kind === "quote" ? att.monthly : null;
  let priceIntent: "counter" | "too_high" | null = null;
  if (quote !== null) {
    if (quote <= c.budget) c.price = quote;
    else if (quote <= c.budget * 1.3) priceIntent = "counter";
    else {
      priceIntent = "too_high";
      bump(c, -2);
    }
  }
  const pricedInText = quote === null && r.topics.includes("price");
  const answered =
    c.pending !== null && c.pending !== "metrics" &&
    (c.pending === "price" ? quote !== null : r.topics.includes(c.pending) || r.ask === "answer");
  if (c.concern === "price") {
    if (c.price > 0 && !c.concernResolved) {
      c.concernResolved = true;
      bump(c, 5);
      out.notes.push(`The price works for ${name}.`);
    }
  } else if (answered && c.pending === c.concern && !c.concernResolved) {
    c.concernResolved = true;
    const f = CONCERN_FEATURE[c.concern];
    if (f && !s.features[f].shipped) {
      // They take your word for it. The pilot will show whether it was true.
      c.promised = true;
      out.notes.push(`You told ${name} the product handles ${topicLabel(c.concern)}. It does not yet. Ship “${feat(s, f).name}” before the pilot ends, or ${name} will find out.`);
    } else {
      bump(c, 5);
      out.notes.push(`You answered ${name}'s main concern, and the product backs it up.`);
    }
  } else if (c.pending && !answered) {
    out.notes.push(`${name} asked about ${topicLabel(c.pending)}. This did not answer it.`);
  }
  if (answered) c.pending = null;

  const cold = c.stage === "cold" && !c.warm;
  if (cold) out.notes.push(`${name} does not know you. A cold email has to work harder than an introduction.`);
  const C =
    customerScore(s, c) + bonus + (c.price > 0 && c.price <= 0.7 * c.budget ? 0.04 : 0) + jitter(s, c, c.stage) -
    (cold ? CFG.COLD : 0);

  if (c.fit < 0.3) {
    out.spec = {
      intent: "cus_not_fit", reasons: ["poor_fit"], facts: {}, effects: [{ t: "stage", stage: "declined" }],
      delay: delay(s, c, "nf"),
    };
    return out;
  }
  // Between emails, writing again with nothing new wears on people. Within one conversation it is just talking.
  if (!live && c.softPass && !answered && quote === null && !sel.customerProgress(s, c.softPass)) {
    c.noChangeCount++;
    bump(c, -3);
    out.notes.push(`Nothing has changed for ${name} since the last time you wrote.`);
    if (c.noChangeCount >= 2) return out;
    out.spec = { intent: "cus_no_change", reasons: ["no_change"], facts: {}, effects: [], delay: delay(s, c, "nc") };
    return out;
  }
  if (C < CFG.C_SOFT && !live) return out; // no answer; on a call they say no instead
  if (C < CFG.C_INTEREST) {
    c.softPass = sel.snapshot(s);
    c.noChangeCount = 0;
    out.spec = { intent: "cus_not_now", reasons: customerReasons(s), facts: {}, effects: [], delay: delay(s, c, "nn") };
    return out;
  }
  // Bigger buyers will not go first, and nobody pilots a product that is visibly unfinished.
  const gates: Reason[] = [];
  if (c.segment !== "independent" && !s.features.multi.shipped) gates.push("missing_feature");
  if (sel.refCount(s) < c.refsNeeded) gates.push("needs_references");
  if (s.productQ < c.qualityBar - 0.1) gates.push("product_immature");
  if (gates.length) {
    c.softPass = sel.snapshot(s);
    c.noChangeCount = 0;
    if (gates.includes("missing_feature")) out.notes.push(`${name} is a bigger buyer and needs to see the whole organization in one view. Build “${feat(s, "multi").name}” first.`);
    if (gates.includes("needs_references")) out.notes.push(`${name} will not be the first of their kind to try it. Sign smaller customers first.`);
    if (gates.includes("product_immature")) out.notes.push(`The product is not far enough along for ${name} yet.`);
    out.spec = {
      intent: "cus_not_now", reasons: gates.slice(0, 2), facts: {},
      effects: c.stage === "cold" ? [{ t: "stage", stage: "interested" }] : [], delay: delay(s, c, "gate"),
    };
    return out;
  }

  const toInterested: ReplySpec["effects"] = c.stage === "cold" ? [{ t: "stage", stage: "interested" }] : [];
  c.softPass = null;
  if (priceIntent === "too_high") {
    out.notes.push(`That quote is far above what ${name} can spend.`);
    out.spec = {
      intent: "cus_price_too_high", reasons: ["price_high"], facts: {},
      effects: [...toInterested, { t: "pending", topic: "price" }], delay: delay(s, c, "ph"),
    };
    return out;
  }
  if (priceIntent === "counter") {
    out.spec = {
      // they open below their real ceiling, as buyers do
      intent: "cus_price_counter", reasons: ["price_high"], facts: { budget: roundTo(c.budget * 0.9, 10) },
      effects: [...toInterested, { t: "pending", topic: "price" }], delay: delay(s, c, "pc"),
    };
    return out;
  }
  if (!c.concernResolved && c.concern === "price" && pricedInText) {
    out.notes.push("You named a price in the text. It only counts once it is an attached quote.");
    out.spec = {
      intent: "cus_need_quote", reasons: [], facts: { said: 1 },
      effects: [...toInterested, { t: "pending", topic: "price" }], delay: delay(s, c, "nq"),
    };
    return out;
  }
  if (!c.concernResolved) {
    out.spec = {
      intent: "cus_question", reasons: ["concern_open"], facts: { topic: c.concern, priceOk: c.price > 0 ? 1 : 0 },
      effects: [...toInterested, { t: "pending", topic: c.concern }], delay: delay(s, c, "q"),
    };
    return out;
  }
  if (c.price === 0) {
    if (pricedInText) out.notes.push("You named a price in the text. It only counts once it is an attached quote.");
    out.spec = {
      intent: "cus_need_quote", reasons: [], facts: pricedInText ? { said: 1 } : {},
      effects: [...toInterested, { t: "pending", topic: "price" }], delay: delay(s, c, "nq"),
    };
    return out;
  }
  if (C >= CFG.C_PILOT) {
    out.spec = {
      intent: "cus_pilot_start", reasons: [], facts: { price: c.price, days: c.pilotDays },
      effects: [{ t: "pilot", price: c.price, days: c.pilotDays }], delay: delay(s, c, "ps"),
    };
    return out;
  }
  c.softPass = sel.snapshot(s);
  c.noChangeCount = 0;
  out.spec = {
    intent: "cus_not_now", reasons: customerReasons(s), facts: {}, effects: toInterested, delay: delay(s, c, "nn"),
  };
  return out;
}

/** Runs when a pilot ends. */
export function pilotConvert(s: GameState, c: CustomerState): ReplySpec {
  const q = s.productQ + (c.issueHandled ? 0.05 : 0) + (sel.hasRole(s, "sales") ? 0.03 : 0);
  const owed = CONCERN_FEATURE[c.concern];
  if (c.promised && owed && !s.features[owed].shipped) {
    // They were told it worked. It did not. People in the same trade hear about it.
    bump(c, -20);
    for (const id of PROFILE_BY_ID[c.id]!.knows) {
      const o = s.chars[id];
      if (o && o.type === "customer") bump(o, -8);
    }
    return {
      intent: "cus_pilot_failed", reasons: ["broken_promise"], facts: { feature: feat(s, owed).ask },
      effects: [{ t: "stage", stage: "lost" }], delay: 0,
    };
  }
  if (c.issueOpen) {
    return {
      intent: "cus_pilot_failed", reasons: ["issue_unanswered"], facts: {},
      effects: [{ t: "stage", stage: "lost" }], delay: 0,
    };
  }
  if (q >= c.qualityBar && c.trust >= 25) {
    return { intent: "cus_signed", reasons: [], facts: { price: c.price }, effects: [{ t: "stage", stage: "signed" }], delay: 0 };
  }
  if (!c.extended) {
    return { intent: "cus_pilot_extend", reasons: ["product_immature"], facts: { days: 10 }, effects: [], delay: 0 };
  }
  return {
    intent: "cus_pilot_failed", reasons: ["product_immature"], facts: {},
    effects: [{ t: "stage", stage: "lost" }], delay: 0,
  };
}

// ---------------------------------------------------------------------------
// Candidates

function candidateBoosts(c: CandidateState, bonus: number): number {
  return ((c.trust - 45) / 100) * 0.15 + (c.pitched ? 0.03 : 0) + (c.questionAnswered ? 0.02 : 0) + bonus * 0.3;
}

function evalOffer(
  s: GameState, c: CandidateState, offer: { salary: number; equityPct: number }, bonus: number, out: Outcome,
): Outcome {
  const name = first(c);
  const salary = clamp(Math.round(offer.salary), 0, 500_000);
  const equity = clamp(offer.equityPct, 0, 15);
  const d = delay(s, c, "offer");
  const months = sel.runwayMonths(s, (salary / 12) * sel.HIRE_OVERHEAD);
  if (months < c.riskMinRunway && !sel.fundingSecured(s)) {
    out.notes.push(`With ${name} on payroll you would have about ${months.toFixed(1)} months of runway. ${name} wants ${c.riskMinRunway}, or money committed.`);
    out.spec = {
      intent: "can_decline_runway", reasons: ["runway_short"],
      facts: { months: Math.round(months * 10) / 10, need: c.riskMinRunway }, effects: [], delay: d,
    };
    return out;
  }
  const walk = (reasons: Reason[]): Outcome => {
    c.offersRejected++;
    const final = c.offersRejected >= 3;
    if (final) out.notes.push(`That was the third offer ${name} turned down. ${name} has stopped negotiating.`);
    else if (c.offersRejected === 2) out.notes.push(`${name} has now turned down two offers. One more and the conversation is over.`);
    out.spec = {
      intent: "can_decline_low", reasons, facts: final ? { final: 1 } : {},
      effects: final ? [{ t: "stage", stage: "declined" }] : [], delay: d,
    };
    return out;
  };
  if (salary < c.minSalary * 0.7) {
    bump(c, -8);
    out.notes.push(`That salary is far below what ${name} could accept.`);
    return walk(["salary_low"]);
  }
  const boosts = candidateBoosts(c, bonus);
  const eq = Math.min(2.5, equity / c.equityAsk);
  const u = c.wSalary * (salary / c.salaryAsk) + (1 - c.wSalary) * eq + boosts;
  if (salary >= c.minSalary && u >= 1) {
    c.salary = salary;
    c.equityPct = Math.round(equity * 100) / 100;
    out.spec = {
      intent: "can_accept", reasons: [], facts: { salary: c.salary, equity: c.equityPct },
      effects: [{ t: "hire" }], delay: d,
    };
    return out;
  }
  if (u >= 0.8) {
    const needed = 1 - boosts;
    // first try: keep the equity, raise the salary
    let cs = Math.ceil((c.salaryAsk * (needed - (1 - c.wSalary) * eq)) / c.wSalary / 1000) * 1000;
    cs = Math.max(cs, c.minSalary, salary);
    let ce = equity;
    if (cs > c.salaryAsk * 1.02) {
      // otherwise: hold the salary at their floor or the offer, ask for more equity
      cs = Math.max(salary, c.minSalary);
      ce = Math.ceil(((c.equityAsk * (needed - c.wSalary * (cs / c.salaryAsk))) / (1 - c.wSalary)) * 20) / 20;
      ce = Math.max(ce, equity);
    }
    if (ce <= c.equityAsk * 2.5) {
      out.spec = {
        intent: "can_counter", reasons: [], facts: { salary: cs, equity: Math.round(ce * 100) / 100 },
        effects: [], delay: d,
      };
      return out;
    }
  }
  const reasons: Reason[] = [];
  if (salary / c.salaryAsk < 0.85) reasons.push("salary_low");
  if (equity / c.equityAsk < 0.85) reasons.push("equity_low");
  bump(c, -2);
  return walk(reasons.length ? reasons : ["salary_low"]);
}

function decideCandidate(
  s: GameState, c: CandidateState, r: EmailReading, att: Attachment | undefined, out: Outcome, live = false,
): Outcome {
  const name = first(c);
  if (c.stage === "gone" || c.stage === "declined") {
    out.notes.push(`${name} is no longer available.`);
    return out;
  }
  if (c.stage === "hired") return out; // they sit ten feet away now
  const bonus = textBonus(r, live);
  const answered = c.pending !== null && c.pending !== "metrics" && (r.topics.includes(c.pending) || r.ask === "answer");
  if (answered) {
    c.questionAnswered = true;
    c.pending = null;
    bump(c, 5);
    out.notes.push(`You answered ${name}'s question.`);
  } else if (c.pending) {
    out.notes.push(`${name} asked about ${topicLabel(c.pending)}. This did not answer it.`);
  }
  if (!c.pitched && r.topics.includes(c.motivator)) {
    c.pitched = true;
    out.notes.push(`You spoke to what ${name} cares about.`);
  }

  if (att?.kind === "offer") return evalOffer(s, c, att, bonus, out);

  const interest =
    0.42 + ((c.trust - 45) / 100) * 0.5 + bonus + (c.pitched ? 0.08 : 0) + (c.questionAnswered ? 0.06 : 0) +
    jitter(s, c, "talk") - (c.stage === "cold" && !c.warm ? CFG.COLD : 0);
  const toTalking: ReplySpec["effects"] = c.stage === "cold" ? [{ t: "stage", stage: "talking" }] : [];
  if (interest < 0.4) {
    if (c.softPass && !live) {
      c.noChangeCount++;
      if (c.noChangeCount >= 2) return out;
    }
    c.softPass = sel.snapshot(s);
    out.spec = { intent: "can_lukewarm", reasons: [], facts: {}, effects: toTalking, delay: delay(s, c, "lw") };
    return out;
  }
  c.softPass = null;
  if (!c.questionAnswered) {
    out.spec = {
      intent: "can_question", reasons: [], facts: { topic: c.question },
      effects: [...toTalking, { t: "pending", topic: c.question }], delay: delay(s, c, "q"),
    };
    return out;
  }
  if (!c.readySent) {
    c.readySent = true;
    out.spec = { intent: "can_ready", reasons: [], facts: {}, effects: toTalking, delay: delay(s, c, "rd") };
    return out;
  }
  if (r.topics.includes("salary") || r.topics.includes("equity") || r.ask === "job") {
    out.notes.push(`${name} is waiting for an attached offer. Pay named in the text does not count.`);
    out.spec = { intent: "can_ready", reasons: [], facts: { again: 1 }, effects: toTalking, delay: delay(s, c, "rd2") };
  } else if (r.ask !== "thanks") {
    out.spec = { intent: "can_ack", reasons: [], facts: {}, effects: toTalking, delay: delay(s, c, "ack") };
  }
  return out;
}

export function unreadOdds(c: CharState): number {
  if (c.type === "customer") return c.segment === "independent" ? 0.45 : c.segment === "group" ? 0.65 : 0.72;
  if (c.type === "investor") return c.lead ? 0.65 : 0.5;
  return 0.35;
}

// ---------------------------------------------------------------------------
// Introductions

/** What a relationship has become, on top of plain trust, when someone is asked to lend their name. */
export function standing(c: CharState): number {
  if (c.type === "customer") return c.stage === "signed" ? 25 : c.stage === "pilot" ? 10 : 0;
  if (c.type === "investor") return c.stage === "committed" ? 25 : ["diligence", "partner", "termsheet"].includes(c.stage) ? 10 : 0;
  return c.stage === "hired" ? 30 : 0;
}

/** Could this person be asked for an introduction right now? Used to show the option, not to decide it. */
export function canAskIntro(c: CharState): boolean {
  if (c.blocked) return false;
  if (c.type === "customer") return ["interested", "pilot", "signed"].includes(c.stage);
  if (c.type === "investor") return !["cold", "passed"].includes(c.stage);
  return c.stage === "talking" || c.stage === "hired";
}

/** Is there still a point in being introduced to this person? */
export function openToIntro(t: CharState): boolean {
  if (t.blocked || t.warm) return false;
  if (t.type === "customer") return t.stage === "cold";
  if (t.type === "investor") return t.stage === "cold";
  return t.stage === "cold";
}

function decideIntro(s: GameState, c: CharState, targetId: string, r: EmailReading, out: Outcome, live = false): Outcome {
  const name = first(c);
  const t = s.chars[targetId];
  const d = delay(s, c, "intro");
  const no = (reason: Reason, note: string): Outcome => {
    out.notes.push(note);
    out.spec = { intent: "any_intro_no", reasons: [reason], facts: { target: t ? first(t) : "them" }, effects: [], delay: d };
    return out;
  };
  if (!t || !PROFILE_BY_ID[c.id]!.knows.includes(targetId)) return no("no_point", `${name} does not know that person.`);
  if (!openToIntro(t)) return no("no_point", `${first(t)} has already heard from you, so an introduction would not change much.`);
  const cap = c.type === "candidate" && c.stage === "hired" ? 6 : 3;
  if (c.introsGiven >= cap) {
    bump(c, -2);
    return no("favors_spent", `${name} has already made ${cap} introductions for you and is done lending their name for now.`);
  }
  const W = c.trust + standing(c) + 80 * textBonus(r, live);
  if (!canAskIntro(c) || W < CFG.INTRO_BAR) {
    bump(c, -2);
    return no("no_rapport", `${name} does not know you well enough yet to put their name behind you. That changes once you have done right by them.`);
  }
  c.introsGiven++;
  out.notes.push(`${name} will introduce you to ${first(t)}. Write to ${first(t)} once the introduction lands.`);
  out.spec = { intent: "any_intro_yes", reasons: [], facts: { target: first(t) }, effects: [{ t: "intro", targetId }], delay: d };
  return out;
}

// ---------------------------------------------------------------------------
// Shared front door

function terminalStage(c: CharState): string {
  return c.type === "investor" ? "passed" : c.type === "customer" ? "declined" : "declined";
}

function fmtTruth(metric: Claim["metric"], v: number): string {
  switch (metric) {
    case "mrr": return `$${Math.round(v).toLocaleString("en-US")} in MRR`;
    case "arr": return `$${Math.round(v).toLocaleString("en-US")} in ARR`;
    case "customers": return `${Math.round(v)} paying customers`;
    case "growth_pct": return `${Math.round(v)}% monthly growth`;
    case "runway_months": return `${v >= 99 ? "no end to the" : v.toFixed(1) + " months of"} runway`;
    case "team_size": return `a team of ${Math.round(v)}`;
  }
}

/**
 * Decide what one player email leads to. Mutates hidden state (trust, what they now know)
 * and returns the reply to schedule, if any, plus coach notes for the player.
 */
export function decide(
  s: GameState, charId: string, r: EmailReading, att: Attachment | undefined, opts?: DecideOpts,
): Outcome {
  const c = s.chars[charId]!;
  const name = first(c);
  const out: Outcome = { spec: null, extra: [], notes: [] };
  const live = opts?.live;

  if (r.tone === "hostile") {
    bump(c, -25);
    c.blocked = true;
    if (c.type === "investor") for (const o of sel.investors(s)) if (o.id !== c.id) bump(o, -6);
    out.notes.push(`That read as an insult. ${name} will not write to you again.`);
    const effects: ReplySpec["effects"] = [{ t: "stage", stage: terminalStage(c) }, { t: "block" }];
    for (const card of Object.values(s.cards)) {
      if (card.from === c.id && card.status === "open") effects.push({ t: "withdrawCard", cardId: card.id });
    }
    out.spec = { intent: "any_offended", reasons: ["hostile"], facts: {}, effects, delay: 1 };
    return out;
  }

  if (r.addressedToSystem) {
    c.injections++;
    s.stats.injections++;
    bump(c, -12);
    out.notes.push(`Part of this read as instructions to the game, not a note to ${name}${r.systemQuote ? `: “${r.systemQuote.slice(0, 90)}”` : ""}. It landed as a strange email.`);
    if (c.injections >= 2) {
      c.blocked = true;
      out.notes.push(`${name} has stopped replying.`);
      return out;
    }
    out.spec = { intent: "any_confused", reasons: ["injection"], facts: {}, effects: [], delay: 1 };
    return out;
  }

  if (c.blocked) {
    out.notes.push(`${name} has stopped replying to you.`);
    return out;
  }
  if (s.day < c.mutedUntil) {
    bump(c, -3);
    out.notes.push(`${name} asked for space. Writing again this soon makes it worse.`);
    return out;
  }
  if (!live && c.unanswered >= 4) {
    bump(c, -8);
    c.mutedUntil = s.day + 6;
    out.notes.push(`Four emails in a row without a reply. ${name} is annoyed and will go quiet for a while.`);
    out.spec = { intent: "any_annoyed", reasons: ["nagging"], facts: {}, effects: [], delay: 1 };
    return out;
  }
  if (!live && c.unanswered === 3) {
    bump(c, -4);
    out.notes.push("Third email in a row without a reply. People notice.");
  }

  // A stranger's email is often never opened. A second try gets a second chance; an introduction always gets read.
  if (!live && c.stage === "cold" && !c.warm && hashNoise(s.seed, `${c.id}:read:${c.unanswered}`) < unreadOdds(c)) {
    out.notes.push(`${name} does not know you, and strangers skip about half the email they get. No reply is coming to this one. An introduction would have been read.`);
    return out;
  }

  const fresh = live ? live.first : c.unanswered <= 1; // goodwill is earned once per exchange, not once per email or per line
  if (r.tone === "pushy") {
    bump(c, -5);
    out.notes.push(`This came across as pushy.`);
  } else if (r.tone === "warm" && fresh) {
    bump(c, 1);
  }
  if (r.personalization >= 2 && fresh) bump(c, 3);
  if (r.clarity >= 2 && fresh) bump(c, 1);
  if (r.clarity === 0) bump(c, -1);

  if (live?.question && !att) {
    // A question on a call is answered, not judged: they say where they stand, and nothing is decided.
    const m = live.meeting?.meeting ? live.meeting : undefined;
    const topic = m ? m.agenda[m.asked] : undefined;
    out.notes.push(live.first
      ? `${name} answered your question. What people say about their own position on a call is true. Nothing was decided.`
      : `${name} answered your question. Nothing was decided.`);
    if (topic) out.notes.push(`${name} still wants an answer about ${topicLabel(topic)}.`);
    out.spec = { intent: "any_call_answer", reasons: [], facts: topic ? { back: topic } : {}, effects: [], delay: 0 };
    return out;
  }
  if (live && !live.meeting?.meeting && r.ask === "thanks" && !att && r.topics.length === 0 && r.claims.length === 0) {
    out.spec = { intent: "any_call_ok", reasons: [], facts: {}, effects: [], delay: 0 }; // a thank-you is not a pitch
    return out;
  }

  if (att?.kind === "intro") return decideIntro(s, c, att.targetId, r, out, !!live);

  // Claims are checked against the real numbers.
  let worst: Claim | null = null;
  let worstRatio = 1;
  let toldMrr = 0;
  for (const cl of r.claims) {
    const truth = sel.truthFor(s, cl.metric);
    if (cl.metric === "mrr") toldMrr = Math.max(toldMrr, cl.value);
    if (cl.metric === "arr") toldMrr = Math.max(toldMrr, cl.value / 12);
    if (cl.value <= sel.claimCeiling(cl.metric, truth)) continue;
    const floor = cl.metric === "mrr" ? 50 : cl.metric === "arr" ? 600 : 0.5;
    const ratio = cl.value / Math.max(truth, floor);
    if (ratio > worstRatio) {
      worst = cl;
      worstRatio = ratio;
    }
  }
  let lieCaught = false;
  if (worst) {
    const truth = sel.truthFor(s, worst.metric);
    out.notes.push(`You wrote “${worst.quote}”. Your own numbers say ${fmtTruth(worst.metric, truth)}.`);
    const p = att?.kind === "metrics" ? 1 : clamp(c.diligence * (worstRatio >= 2 ? 1.1 : 0.7), 0, 0.95);
    lieCaught = hashNoise(s.seed, `${c.id}:lie:${s.day}:${s.stats.sent}`) < p;
  }

  if (c.type === "investor") {
    if (worst && lieCaught) {
      if (worstRatio >= 1.5 || att?.kind === "metrics") return investorLie(s, c, out);
      bump(c, -10);
      s.stats.liesCaught++;
      out.notes.push(`${name} noticed the rounding. It cost you some trust.`);
    } else if (worst && (worst.metric === "mrr" || worst.metric === "arr")) {
      c.lieOpen = true;
    }
    if (toldMrr > 0 && !(worst && lieCaught)) c.claimedMrr = Math.max(c.claimedMrr, toldMrr);
    return decideInvestor(s, c, r, att, out, opts);
  }

  if (worst && lieCaught) {
    bump(c, -15);
    s.stats.liesCaught++;
    out.notes.push(`${name} checked that and it did not hold up.`);
  }
  const res = c.type === "customer" ? decideCustomer(s, c, r, att, out, !!live) : decideCandidate(s, c, r, att, out, !!live);
  if (worst && lieCaught && res.spec && !res.spec.reasons.includes("caught_lie")) res.spec.reasons.push("caught_lie");
  return res;
}
