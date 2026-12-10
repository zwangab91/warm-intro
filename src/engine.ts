// The simulation kernel: state transitions only. No DOM, no network, no model calls.
// Given the same seed and the same readings, a run replays exactly.

import { ORDER, PROFILE_BY_ID, rollCharacters } from "./characters.ts";
import { MAX_EMAIL_CHARS } from "./reader.ts";
import { clamp, hashNoise } from "./rng.ts";
import { type ReadContext } from "./reader.ts";
import { counterTermSheet, decide, lieAtClosing, meetingOutcome, openLie, pilotConvert } from "./rules.ts";
import * as sel from "./selectors.ts";
import type {
  Attachment, CandidateState, Card, CharState, CustomerState, DayReport, EmailReading, Ending, GameState,
  InvestorState, Message, ReplySpec, SimEvent,
} from "./types.ts";
import { money, moneyShort, openingEmails, scriptedReply } from "./writer.ts";

export const START = {
  cash: 28_000,
  baseBurn: 8_000, // you, rent, servers
  selfServeMrr: 480, // a dozen small cafés on the $40 plan
  productQ: 0.3,
  focus: 3, // emails you can write in a day
};

/** The run ends here if the round has not closed. */
export const HORIZON = 90;

export const ROLE_LABEL: Record<CandidateState["role"], string> = {
  engineer: "founding engineer", sales: "head of sales", designer: "product designer",
};

export function newGame(seed: number, founder = "Jordan Avery", company = "Ladle"): GameState {
  const s: GameState = {
    v: 1, seed: seed >>> 0, rng: (seed >>> 0) ^ 0x9e3779b9, day: 1, status: "playing", ending: null,
    founder: founder.trim().slice(0, 40) || "Jordan Avery", company: company.trim().slice(0, 30) || "Ladle",
    cash: START.cash, baseBurn: START.baseBurn, selfServeMrr: START.selfServeMrr, productQ: START.productQ,
    mrrHistory: [], focus: START.focus, focusMax: START.focus, meetingToday: false,
    chars: {}, threads: {}, events: [], cards: {}, nextId: 0, journal: [],
    stats: { sent: 0, liesCaught: 0, injections: 0 },
  };
  s.chars = rollCharacters(s);
  for (const id of ORDER) s.threads[id] = [];

  // Three people have already written. Each is waiting on one question.
  const rosa = s.chars.rosa as CustomerState;
  rosa.stage = "interested";
  rosa.pending = "price";
  const margo = s.chars.margo as InvestorState;
  margo.stage = "engaged";
  margo.pending = "traction";
  const arjun = s.chars.arjun as CandidateState;
  arjun.stage = "talking";
  arjun.pending = "runway";
  const intents = { rosa: "cus_question", margo: "inv_question", arjun: "can_question" } as const;
  for (const o of openingEmails(s)) {
    s.threads[o.charId]!.push({
      id: sel.newId(s, "m"), day: 1, from: "them", body: o.body, unread: true,
      meta: { intent: intents[o.charId as keyof typeof intents], reasons: [], facts: {} },
    });
  }
  for (const c of sel.candidates(s)) {
    if (c.deadlineDay > 0) {
      s.events.push({ id: sel.newId(s, "e"), type: "deadline_warning", day: c.deadlineDay - 6, charId: c.id });
      s.events.push({ id: sel.newId(s, "e"), type: "deadline", day: c.deadlineDay, charId: c.id });
    }
  }
  s.mrrHistory.push(sel.mrr(s));
  note(s, `You have ${money(s.cash)} in the bank and three emails waiting.`);
  return s;
}

function note(s: GameState, text: string): void {
  s.journal.push({ day: s.day, text });
  if (s.journal.length > 60) s.journal.shift();
}

/** What a reader is told about the recipient. Public profile plus the question they are waiting on. */
export function readContext(s: GameState, charId: string): ReadContext {
  const p = PROFILE_BY_ID[charId]!;
  return { type: p.type, first: p.first, org: p.org, hooks: p.hooks, pending: s.chars[charId]!.pending };
}

export function findMessage(s: GameState, id: string): { charId: string; msg: Message } | null {
  for (const charId of ORDER) {
    const msg = s.threads[charId]?.find((m) => m.id === id);
    if (msg) return { charId, msg };
  }
  return null;
}

export function pendingMessages(s: GameState): { charId: string; msg: Message }[] {
  const out: { charId: string; msg: Message }[] = [];
  for (const charId of ORDER) for (const msg of s.threads[charId] ?? []) if (msg.pending) out.push({ charId, msg });
  return out;
}

export function metricsSnapshot(s: GameState): Attachment {
  return {
    kind: "metrics", day: s.day, mrr: Math.round(sel.mrr(s)), pilotMrr: Math.round(sel.pilotMrr(s)), customers: sel.payingCustomers(s),
    growthPct: sel.growthPct(s), runwayMonths: Math.round(sel.runwayMonths(s) * 10) / 10, team: sel.teamSize(s),
  };
}

export type SendResult = { ok: true; messageId: string } | { ok: false; error: string };

/** Put an email in the outbox. It costs one of the day's emails; what it leads to is decided in processEmail. */
export function sendEmail(s: GameState, charId: string, body: string, attachment?: Attachment): SendResult {
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  const c = s.chars[charId];
  const p = PROFILE_BY_ID[charId];
  if (!c || !p) return { ok: false, error: "Unknown contact." };
  const text = body.trim();
  if (!text) return { ok: false, error: "Write something first." };
  if (s.focus <= 0) return { ok: false, error: "You have no emails left today. End the day to get more." };
  if (c.type === "candidate" && c.stage === "hired") return { ok: false, error: `${p.first} already works with you.` };

  let att: Attachment | undefined;
  if (attachment) {
    if (attachment.kind === "quote") {
      if (c.type !== "customer") return { ok: false, error: "A price quote only makes sense for a customer." };
      const monthly = Math.round(attachment.monthly);
      if (!(monthly >= 1 && monthly <= 100_000)) return { ok: false, error: "Enter a monthly price between $1 and $100,000." };
      att = { kind: "quote", monthly };
    } else if (attachment.kind === "offer") {
      if (c.type !== "candidate") return { ok: false, error: "A job offer only makes sense for a candidate." };
      const salary = Math.round(attachment.salary);
      const equityPct = Math.round(attachment.equityPct * 100) / 100;
      if (!(salary >= 1000 && salary <= 500_000)) return { ok: false, error: "Enter a yearly salary between $1,000 and $500,000." };
      if (!(equityPct >= 0 && equityPct <= 15)) return { ok: false, error: "Enter equity between 0% and 15%." };
      att = { kind: "offer", salary, equityPct };
    } else {
      if (c.type !== "investor") return { ok: false, error: "The metrics snapshot is for investors." };
      att = metricsSnapshot(s); // always the real numbers
    }
  }

  s.focus -= 1;
  s.stats.sent += 1;
  c.unanswered += 1;
  c.contacted = true;
  c.lastEmailDay = s.day;
  const msg: Message = {
    id: sel.newId(s, "m"), day: s.day, from: "player", body: text.slice(0, MAX_EMAIL_CHARS), attachment: att, pending: true,
  };
  s.threads[charId]!.push(msg);
  return { ok: true, messageId: msg.id };
}

function isBinding(spec: ReplySpec): boolean {
  return spec.effects.some((e) => ["hire", "pilot", "card", "meeting", "updateCard", "withdrawCard", "block"].includes(e.t));
}

function schedule(s: GameState, charId: string, spec: ReplySpec, flow: boolean): Extract<SimEvent, { type: "reply" }> {
  const ev = {
    id: sel.newId(s, "e"), type: "reply" as const, day: s.day + Math.max(1, spec.delay), charId, spec, flow,
  };
  s.events.push(ev);
  return ev;
}

/** The reply currently on its way from this person, if any. The UI uses it to pre-write the text. */
export function replyEventFor(s: GameState, charId: string): Extract<SimEvent, { type: "reply" }> | null {
  const id = s.chars[charId]?.pendingReplyId;
  const ev = id ? s.events.find((e) => e.id === id) : undefined;
  return ev && ev.type === "reply" ? ev : null;
}

export function setReplyText(s: GameState, eventId: string, text: string): void {
  const ev = s.events.find((e) => e.id === eventId);
  if (ev && ev.type === "reply") ev.text = text;
}

/** Apply the rules to one sent email, given a reading of it. */
export function processEmail(s: GameState, messageId: string, reading: EmailReading): void {
  const found = findMessage(s, messageId);
  if (!found || !found.msg.pending) return;
  const { charId, msg } = found;
  const c = s.chars[charId]!;
  const p = PROFILE_BY_ID[charId]!;
  const trust0 = c.trust;
  msg.reading = reading;
  msg.pending = false;

  const waiting = replyEventFor(s, charId);
  const severe = reading.tone === "hostile" || reading.addressedToSystem;
  if (waiting && (waiting.flow || isBinding(waiting.spec)) && !severe) {
    // Their answer is already on its way; a second email does not change it.
    const notes = [`${p.first} has not answered your last email yet.`];
    if (c.unanswered >= 3) {
      c.trust = clamp(c.trust - 4, 0, 100);
      notes.push("That is several emails in a row. People notice.");
    }
    if (msg.attachment?.kind === "metrics" && c.type === "investor") c.hasMetricsDay = s.day;
    msg.notes = notes;
    msg.rapport = Math.round(c.trust - trust0);
    return;
  }
  if (waiting) {
    s.events = s.events.filter((e) => e.id !== waiting.id);
    c.pendingReplyId = null;
  }

  const out = decide(s, charId, reading, msg.attachment);
  if (!out.spec && !out.extra.length && !out.notes.length) out.notes.push(`${p.first} is not going to answer this one.`);
  msg.notes = out.notes;
  msg.rapport = Math.round(c.trust - trust0);
  if (out.spec) c.pendingReplyId = schedule(s, charId, out.spec, false).id;
  for (const x of out.extra) schedule(s, charId, x, true);
}

function deliver(s: GameState, c: CharState, spec: ReplySpec, text: string | undefined, report: DayReport): Message | null {
  if (c.blocked && spec.intent !== "any_offended") return null;
  const p = PROFILE_BY_ID[c.id]!;
  const msg: Message = {
    id: sel.newId(s, "m"), day: s.day, from: "them", body: "", unread: true,
    meta: { intent: spec.intent, reasons: spec.reasons, facts: spec.facts, rewritten: Boolean(text) },
  };
  for (const e of spec.effects) {
    switch (e.t) {
      case "stage":
        (c as { stage: string }).stage = e.stage;
        break;
      case "pending":
        c.pending = e.topic;
        break;
      case "meeting": {
        const day = s.day + e.inDays;
        s.events.push({ id: sel.newId(s, "e"), type: "meeting", day, charId: c.id });
        (c as InvestorState).meetingDay = day;
        spec.facts.meetingDay = day;
        note(s, `Meeting with ${p.first} set for day ${day}.`);
        break;
      }
      case "card": {
        const card: Card = { ...e.card };
        s.cards[card.id] = card;
        msg.cardId = card.id;
        s.events.push({ id: sel.newId(s, "e"), type: "card_expire", day: card.expiresDay, cardId: card.id });
        if (card.kind === "termsheet") {
          note(s, `Term sheet from ${p.first}: ${moneyShort(card.amount)} at ${moneyShort(card.postMoney)} post-money.`);
        } else {
          note(s, `${p.first} offered ${moneyShort(card.amount)} on a SAFE at a ${moneyShort(card.cap)} cap.`);
        }
        break;
      }
      case "hire": {
        const cand = c as CandidateState;
        cand.stage = "hired";
        cand.hiredDay = s.day;
        if (cand.role === "designer") s.productQ = Math.min(0.92, s.productQ + 0.04);
        note(s, `${p.first} joined as ${ROLE_LABEL[cand.role]} at ${money(cand.salary)} and ${cand.equityPct}%.`);
        break;
      }
      case "pilot": {
        const cus = c as CustomerState;
        cus.stage = "pilot";
        cus.issueOpen = false;
        const issueIn = 3 + Math.floor(hashNoise(s.seed, `${c.id}:issue`) * 3);
        s.events.push({ id: sel.newId(s, "e"), type: "pilot_issue", day: s.day + issueIn, charId: c.id });
        s.events.push({ id: sel.newId(s, "e"), type: "pilot_convert", day: s.day + e.days, charId: c.id });
        note(s, `${p.first} started a ${e.days}-day pilot at half of ${money(e.price)} a month.`);
        break;
      }
      case "block":
        c.blocked = true;
        break;
      case "mute":
        c.mutedUntil = s.day + e.days;
        break;
      case "updateCard": {
        const card = s.cards[e.cardId];
        if (card && card.kind === "termsheet" && card.status === "open") {
          card.postMoney = e.postMoney;
          note(s, `${p.first} moved the term sheet to ${moneyShort(e.postMoney)} post-money.`);
        }
        break;
      }
      case "withdrawCard": {
        const card = s.cards[e.cardId];
        if (card && card.status === "open") {
          card.status = "withdrawn";
          note(s, `${p.first} withdrew the offer.`);
        }
        break;
      }
      case "softpass":
        break;
    }
  }
  // side effects that belong to particular replies
  if (spec.intent === "cus_signed") note(s, `${p.first} signed at ${money((c as CustomerState).price)} a month.`);
  if (spec.intent === "cus_pilot_failed") note(s, `${p.first} ended the pilot.`);
  if (spec.intent === "cus_pilot_issue") (c as CustomerState).issueOpen = true;
  if (spec.intent === "can_gone") note(s, `${p.first} took another job.`);
  if (c.type === "investor") {
    for (const card of Object.values(s.cards)) {
      if (card.from === c.id && card.kind === "termsheet") card.counterPending = false;
    }
  }

  msg.body = text ?? scriptedReply(s, c.id, spec);
  s.threads[c.id]!.push(msg);
  c.unanswered = 0;
  report.delivered.push({ charId: c.id, messageId: msg.id });
  return msg;
}

function systemLine(s: GameState, charId: string, body: string): void {
  s.threads[charId]!.push({ id: sel.newId(s, "m"), day: s.day, from: "system", body });
}

function finish(s: GameState, ending: Ending): void {
  s.status = ending.kind;
  s.ending = ending;
}

function baseEnding(s: GameState): Pick<Ending, "day" | "mrr" | "team" | "customers"> {
  return {
    day: s.day, mrr: Math.round(sel.mrr(s)),
    team: sel.hires(s).map((c) => PROFILE_BY_ID[c.id]!.first),
    customers: sel.customers(s).filter((c) => c.stage === "signed" || c.stage === "pilot").length,
  };
}

function runEvent(s: GameState, ev: SimEvent, report: DayReport): void {
  switch (ev.type) {
    case "reply": {
      const c = s.chars[ev.charId]!;
      if (c.pendingReplyId === ev.id) c.pendingReplyId = null;
      deliver(s, c, ev.spec, ev.text, report);
      return;
    }
    case "meeting": {
      const c = s.chars[ev.charId] as InvestorState;
      if (c.stage !== "meeting_set" || c.blocked) return;
      c.stage = "met";
      s.meetingToday = true;
      const p = PROFILE_BY_ID[c.id]!;
      systemLine(s, c.id, `You met ${p.first} for ${c.id === "tessa" ? 20 : c.id === "margo" ? 30 : 45} minutes.`);
      report.notes.push(`You met ${p.first} today. That took one of your emails.`);
      const spec = meetingOutcome(s, c);
      c.pendingReplyId = schedule(s, c.id, spec, true).id;
      return;
    }
    case "wire": {
      const c = s.chars[ev.charId] as InvestorState;
      if (openLie(s, c) > 0) {
        // Money does not move on numbers nobody checked.
        for (const card of Object.values(s.cards)) {
          if (card.from === c.id && card.status === "accepted") card.status = "withdrawn";
        }
        note(s, `${PROFILE_BY_ID[c.id]!.first} checked your bank statements before wiring. They did not match what you told her. The money is not coming.`);
        deliver(s, c, lieAtClosing(s, c), undefined, report);
        return;
      }
      c.lieOpen = false;
      s.cash += ev.amount;
      note(s, `${PROFILE_BY_ID[c.id]!.first}'s ${moneyShort(ev.amount)} landed in the bank.`);
      deliver(s, c, { intent: "inv_wire_sent", reasons: [], facts: { amount: ev.amount }, effects: [], delay: 0 }, undefined, report);
      return;
    }
    case "pilot_issue": {
      const c = s.chars[ev.charId] as CustomerState;
      if (c.stage !== "pilot" || c.blocked) return;
      deliver(s, c, { intent: "cus_pilot_issue", reasons: [], facts: {}, effects: [], delay: 0 }, undefined, report);
      return;
    }
    case "pilot_convert": {
      const c = s.chars[ev.charId] as CustomerState;
      if (c.stage !== "pilot") return;
      const spec = pilotConvert(s, c);
      if (c.blocked) {
        c.stage = spec.intent === "cus_signed" ? "signed" : "lost";
        return;
      }
      deliver(s, c, spec, undefined, report);
      if (spec.intent === "cus_pilot_extend") {
        c.extended = true;
        s.events.push({ id: sel.newId(s, "e"), type: "pilot_convert", day: s.day + 10, charId: c.id });
      }
      return;
    }
    case "deadline_warning": {
      const c = s.chars[ev.charId] as CandidateState;
      if (c.stage !== "talking" || c.blocked) return;
      deliver(s, c, { intent: "can_deadline_warning", reasons: ["other_offer"], facts: { day: c.deadlineDay }, effects: [], delay: 0 }, undefined, report);
      return;
    }
    case "deadline": {
      const c = s.chars[ev.charId] as CandidateState;
      if (c.stage !== "cold" && c.stage !== "talking") return;
      const wasTalking = c.stage === "talking";
      // an accepted offer that is still in the mail counts
      const waiting = replyEventFor(s, c.id);
      if (waiting && waiting.spec.intent === "can_accept") return;
      if (waiting) {
        s.events = s.events.filter((e) => e.id !== waiting.id);
        c.pendingReplyId = null;
      }
      if (wasTalking && !c.blocked) {
        deliver(s, c, { intent: "can_gone", reasons: ["other_offer"], facts: {}, effects: [{ t: "stage", stage: "gone" }], delay: 0 }, undefined, report);
      } else {
        c.stage = "gone";
      }
      return;
    }
    case "card_expire": {
      const card = s.cards[ev.cardId];
      if (!card || card.status !== "open") return;
      card.status = "expired";
      const c = s.chars[card.from] as InvestorState;
      c.stage = "engaged";
      c.softPass = sel.snapshot(s, c.id);
      c.noChangeCount = 0;
      note(s, `The offer from ${PROFILE_BY_ID[c.id]!.first} expired.`);
      deliver(s, c, { intent: "inv_ts_lapsed", reasons: [], facts: {}, effects: [], delay: 0 }, undefined, report);
      return;
    }
  }
}

/** Advance one day: money moves, the product improves, mail arrives. */
export function endDay(s: GameState, readPending?: (charId: string, body: string) => EmailReading): DayReport {
  const report: DayReport = { day: s.day, delivered: [], notes: [], ended: false };
  if (s.status !== "playing") {
    report.ended = true;
    return report;
  }
  if (readPending) for (const { charId, msg } of pendingMessages(s)) processEmail(s, msg.id, readPending(charId, msg.body));

  s.cash += (sel.mrr(s) - sel.burn(s)) / 30;
  s.day += 1;
  report.day = s.day;

  const engineer = sel.hasRole(s, "engineer");
  const designer = sel.hasRole(s, "designer");
  s.productQ = Math.min(0.92, s.productQ + 0.002 + (engineer ? 0.004 : 0) + (designer ? 0.001 : 0));
  const organic = ((0.02 + 0.1 * s.productQ) / 30) * (designer ? 1.5 : 1);
  s.selfServeMrr *= 1 + organic;
  s.focusMax = START.focus + (sel.hasRole(s, "sales") ? 1 : 0);
  s.meetingToday = false;

  // Run everything that is due. Events can create further events for the same day.
  for (let guard = 0; guard < 200; guard++) {
    const due = s.events.filter((e) => e.day <= s.day);
    if (!due.length || s.status !== "playing") break;
    const ev = due[0]!;
    s.events = s.events.filter((e) => e.id !== ev.id);
    runEvent(s, ev, report);
  }

  s.mrrHistory.push(sel.mrr(s));
  if (s.mrrHistory.length > 120) s.mrrHistory.shift();
  s.focus = Math.max(0, s.focusMax - (s.meetingToday ? 1 : 0));

  if (s.status === "playing" && s.cash <= 0) {
    s.cash = 0;
    note(s, "The bank account hit zero.");
    finish(s, { kind: "lost", reason: "cash", ...baseEnding(s) });
  } else if (s.status === "playing" && !leadStillPossible(s)) {
    note(s, "Every investor who could lead the round has passed.");
    finish(s, { kind: "lost", reason: "investors", ...baseEnding(s) });
  } else if (s.status === "playing" && s.day > HORIZON) {
    note(s, `Day ${HORIZON} came and went without a lead investor.`);
    finish(s, { kind: "lost", reason: "time", ...baseEnding(s) });
  }
  report.ended = s.status !== "playing";
  return report;
}

/** False once every lead investor is out for good and nothing from them is still in the mail. */
export function leadStillPossible(s: GameState): boolean {
  return sel.investors(s).some((c) => c.lead && c.stage !== "passed" && !c.blocked) ||
    s.events.some((e) => e.type === "reply" && (s.chars[e.charId] as InvestorState).lead === true);
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export function acceptCard(s: GameState, cardId: string): ActionResult {
  const card = s.cards[cardId];
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (!card || card.status !== "open") return { ok: false, error: "That offer is no longer open." };
  const c = s.chars[card.from] as InvestorState;
  const p = PROFILE_BY_ID[c.id]!;
  card.status = "accepted";
  c.stage = "committed";
  c.softPass = null;
  if (card.kind === "safe") {
    s.events.push({ id: sel.newId(s, "e"), type: "wire", day: s.day + 2, charId: c.id, amount: card.amount });
    systemLine(s, c.id, `You signed the SAFE. ${p.first}'s wire should land in two days.`);
    note(s, `You accepted ${moneyShort(card.amount)} from ${p.first}.`);
    return { ok: true };
  }
  card.counterPending = false;
  const cap = sel.capTable(s, { amount: card.amount, postMoney: card.postMoney });
  s.cash += card.amount;
  systemLine(s, c.id, `You signed the term sheet. The seed round is closed.`);
  note(s, `Seed round closed: ${moneyShort(card.amount)} from ${p.first} at ${moneyShort(card.postMoney)} post-money.`);
  finish(s, {
    kind: "won", reason: "closed", leadId: c.id, amount: card.amount, postMoney: card.postMoney, capTable: cap,
    stakeValue: cap.founder * card.postMoney, ...baseEnding(s),
  });
  return { ok: true };
}

export function declineCard(s: GameState, cardId: string): ActionResult {
  const card = s.cards[cardId];
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (!card || card.status !== "open") return { ok: false, error: "That offer is no longer open." };
  const c = s.chars[card.from] as InvestorState;
  const p = PROFILE_BY_ID[c.id]!;
  card.status = "declined";
  if (card.kind === "termsheet") {
    c.stage = "passed";
    c.trust = clamp(c.trust - 5, 0, 100);
    systemLine(s, c.id, `You turned down the term sheet. ${p.first} has moved on.`);
  } else {
    c.stage = "engaged";
    c.softPass = sel.snapshot(s, c.id);
    systemLine(s, c.id, "You turned down the SAFE.");
  }
  note(s, `You declined ${p.first}'s offer.`);
  return { ok: true };
}

export function counterCard(s: GameState, cardId: string, postMoney: number): ActionResult {
  const card = s.cards[cardId];
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (!card || card.status !== "open" || card.kind !== "termsheet") return { ok: false, error: "That term sheet is no longer open." };
  if (card.counterPending) return { ok: false, error: "Wait for their answer to your last counter." };
  if (!(postMoney >= 1e6 && postMoney <= 500e6)) return { ok: false, error: "Enter a post-money valuation between $1M and $500M." };
  const ask = Math.round(postMoney / 1e5) * 1e5;
  const c = s.chars[card.from]!;
  systemLine(s, c.id, `You countered at ${moneyShort(ask)} post-money.`);
  const spec = counterTermSheet(s, card, ask);
  card.counters += 1;
  card.counterPending = true;
  const waiting = replyEventFor(s, c.id);
  if (waiting && !waiting.flow && !isBinding(waiting.spec)) {
    s.events = s.events.filter((e) => e.id !== waiting.id);
  }
  c.pendingReplyId = schedule(s, c.id, spec, true).id;
  return { ok: true };
}

export function quitRun(s: GameState): void {
  if (s.status !== "playing") return;
  note(s, "You shut the company down.");
  finish(s, { kind: "lost", reason: "quit", ...baseEnding(s) });
}

export function markRead(s: GameState, charId: string): void {
  for (const m of s.threads[charId] ?? []) m.unread = false;
}

export function unreadCount(s: GameState, charId: string): number {
  return (s.threads[charId] ?? []).filter((m) => m.unread).length;
}

/** Rapport as the player sees it: 0 to 5 pips. */
export function rapportPips(c: CharState): number {
  return clamp(Math.round(c.trust / 20), 0, 5);
}
