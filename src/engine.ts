// The simulation kernel: state transitions only. No DOM, no network, no model calls.
// Given the same seed and the same readings, a run replays exactly.

import { generateWorld, installWorld, kindOf, legacyPeople, ORDER, PROFILE_BY_ID, PROFILES, registerPeople, rollCharacters, setPeople } from "./characters.ts";
import { asksAbout, deflection, isQuestion, volunteered } from "./discover.ts";
import { marketOf, validMarket, type Market } from "./market.ts";
import { BLOCKS_PER_DAY, feat, FEATURES, POLISH_PER_POINT } from "./product.ts";
import { MAX_EMAIL_CHARS, scriptedRead, type ReadContext } from "./reader.ts";
import { clamp, hashNoise } from "./rng.ts";
import { canAskIntro, counterTermSheet, decide, lieAtClosing, meetingAgenda, meetingOutcome, openLie, openToIntro, pilotConvert, topicLabel } from "./rules.ts";
import * as sel from "./selectors.ts";
import type {
  Attachment, CandidateRole, CandidateState, Card, CharState, CustomerState, DayReport, EmailReading, Ending, FeatureId,
  GameState, InvestorState, Message, ReplySpec, SimEvent, StartId, Topic,
} from "./types.ts";
import { money, moneyShort, openingEmails, scriptedReply } from "./writer.ts";

/** Where a founder can begin. Nothing here is a goal; each is a different first month. */
export interface StartPreset {
  id: StartId; name: string; blurb: string;
  cash: number; baseBurn: number; mrr: number; q: number; blocks: number; job: boolean; sold: number;
}
export const FULL_TIME_BURN = 8_000; // you, rent, servers
export const STARTS: StartPreset[] = [
  { id: "side", name: "A side project that caught on", blurb: "A working first version and a dozen small customers paying $40 a month. $28,000 in the bank.",
    cash: 28_000, baseBurn: FULL_TIME_BURN, mrr: 480, q: 0.3, blocks: BLOCKS_PER_DAY, job: false, sold: 0 },
  { id: "savings", name: "Quit to build it", blurb: "A rough prototype, no customers, and $45,000 of your own savings.",
    cash: 45_000, baseBurn: 7_000, mrr: 0, q: 0.18, blocks: BLOCKS_PER_DAY, job: false, sold: 0 },
  { id: "funded", name: "Friends-and-family money", blurb: "$150,000 from people who believe in you, for 3% of the company. Nothing is built yet.",
    cash: 150_000, baseBurn: 9_000, mrr: 0, q: 0.08, blocks: BLOCKS_PER_DAY, job: false, sold: 0.03 },
  { id: "employed", name: "Nights and weekends", blurb: "You still have a job: two blocks a day, almost no costs, $20,000 saved. Quit when you are ready.",
    cash: 20_000, baseBurn: 1_500, mrr: 0, q: 0.12, blocks: 2, job: true, sold: 0 },
];
export const START = STARTS[0]!;

export const ROLE_LABEL: Record<CandidateState["role"], string> = {
  engineer: "founding engineer", sales: "head of sales", designer: "product designer",
};

export interface NewGameOptions {
  market?: Market | null; // the world made from the player's own idea; leave out for the built-in one
  start?: StartId;
}

export function newGame(seed: number, founder = "Jordan Avery", company = "", opts: NewGameOptions = {}): GameState {
  const market = opts.market && validMarket(opts.market) ? opts.market : null;
  const start = STARTS.find((x) => x.id === opts.start) ?? START;
  const s: GameState = {
    v: 3, seed: seed >>> 0, rng: (seed >>> 0) ^ 0x9e3779b9, day: 1, status: "playing", ending: null,
    founder: founder.trim().slice(0, 40) || "Jordan Avery", company: company.trim().slice(0, 30) || (market ? "Untitled Co" : "Ladle"),
    cash: start.cash, baseBurn: start.baseBurn, selfServeMrr: start.mrr, productQ: start.q,
    mrrHistory: [], focus: start.blocks, focusMax: start.blocks, meetingToday: false,
    features: {
      setup: { done: 0, shipped: false }, review: { done: 0, shipped: false }, export: { done: 0, shipped: false },
      multi: { done: 0, shipped: false }, security: { done: 0, shipped: false },
    },
    building: "polish", openRoles: [], inbound: 0,
    market, start: start.id, job: start.job, blocksBase: start.blocks, sold: start.sold, round: null, milestones: [],
    call: null, calledToday: [],
    searches: 0, people: [],
    chars: {}, threads: {}, events: [], cards: {}, nextId: 0, journal: [],
    stats: { sent: 0, liesCaught: 0, injections: 0 },
  };
  const openers = installWorld(s.seed, marketOf(s));
  s.people = [...PROFILES];
  s.chars = rollCharacters(s);
  for (const id of ORDER) s.threads[id] = [];

  // Three people have already written: a buyer, an angel and an engineer. Each is waiting on one question.
  // the hand-written openers talk about a product people already use, so they belong to that start only
  const written = new Map(market || start.id !== "side" ? [] : openingEmails(s).map((o) => [o.charId, o.body]));
  for (const id of openers) {
    const c = s.chars[id]!;
    c.warm = "inbound";
    let spec: ReplySpec;
    if (c.type === "customer") {
      c.stage = "interested";
      c.pending = "price";
      spec = { intent: written.has(id) ? "cus_question" : "cus_inbound", reasons: [], facts: {}, effects: [], delay: 0 };
    } else if (c.type === "investor") {
      c.stage = "engaged";
      c.pending = "traction";
      spec = { intent: written.has(id) ? "inv_question" : "inv_inbound", reasons: [], facts: {}, effects: [], delay: 0 };
    } else {
      c.stage = "talking";
      c.pending = c.question;
      spec = { intent: written.has(id) ? "can_question" : "can_apply", reasons: [], facts: { topic: c.question }, effects: [], delay: 0 };
    }
    s.threads[id]!.push({
      id: sel.newId(s, "m"), day: 1, from: "them", body: written.get(id) ?? scriptedReply(s, id, spec, true), unread: true,
      meta: { intent: spec.intent, reasons: [], facts: spec.facts },
    });
  }
  for (const c of sel.candidates(s)) {
    if (c.deadlineDay > 0) {
      s.events.push({ id: sel.newId(s, "e"), type: "deadline_warning", day: c.deadlineDay - 6, charId: c.id });
      s.events.push({ id: sel.newId(s, "e"), type: "deadline", day: c.deadlineDay, charId: c.id });
    }
  }
  s.mrrHistory.push(sel.mrr(s));
  note(s, `You have ${money(s.cash)} in the bank, ${openers.length} emails waiting, and ${ORDER.length - openers.length} people out there who have never heard of you.`);
  return s;
}

/**
 * Open a run saved by the previous version. Its people are rebuilt once, the way that version made
 * them, and stored; from then on the save stands on its own. The 90-day deadline it had is gone.
 */
export function migrateV2(old: Record<string, unknown>): GameState | null {
  try {
    const o = old as unknown as Omit<GameState, "v"> & { found?: GameState["people"]; v: number };
    if (!o || o.v !== 2 || !o.chars || !o.threads || !o.features) return null;
    const found = (Array.isArray(o.found) ? o.found : []).map((p) => ({ ...p, kind: kindOf(p) }));
    const s = { ...(JSON.parse(JSON.stringify(o)) as GameState), v: 3 as const };
    delete (s as { found?: unknown }).found;
    s.people = [...legacyPeople(o.seed >>> 0), ...found];
    Object.assign(s, { market: null, start: "side", job: false, blocksBase: BLOCKS_PER_DAY, sold: 0, round: null, milestones: [] });
    if (s.ending && !["cash", "quit", "closed"].includes(s.ending.reason)) {
      // it ended on the old deadline, which no longer exists: the company is still alive
      s.status = "playing";
      s.ending = null;
    }
    if (s.ending && s.ending.kind === "won" && s.ending.leadId) {
      const e = s.ending;
      s.round = { day: e.day, leadId: e.leadId!, amount: e.amount ?? 0, postMoney: e.postMoney ?? 0, capTable: e.capTable!, stakeValue: e.stakeValue ?? 0 };
      s.status = "playing";
      s.ending = null;
    }
    if (!s.people.every((p) => s.chars[p.id]) ) return null;
    return s;
  } catch {
    return null;
  }
}

function note(s: GameState, text: string): void {
  s.journal.push({ day: s.day, text });
  if (s.journal.length > 60) s.journal.shift();
}

/** What a reader is told about the recipient. Public profile plus the question they are waiting on. */
export function readContext(s: GameState, charId: string): ReadContext {
  const p = PROFILE_BY_ID[charId]!;
  return { type: p.type, first: p.first, org: p.org, hooks: p.hooks, pending: s.chars[charId]!.pending, live: s.call?.charId === charId };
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

/**
 * Put an email in the outbox. It costs one of the day's blocks; what it leads to is decided in processEmail.
 * With live set, it is a line said on the call that is open with this person: no block, and they answer now.
 */
export function sendEmail(s: GameState, charId: string, body: string, attachment?: Attachment, live = false): SendResult {
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  const c = s.chars[charId];
  const p = PROFILE_BY_ID[charId];
  if (!c || !p) return { ok: false, error: "Unknown contact." };
  if (live) {
    if (!s.call || s.call.charId !== charId) return { ok: false, error: `You are not on a call with ${p.first}.` };
    if (s.call.said >= CALL_LINES) return { ok: false, error: `${p.first} has to go.` };
    if (s.call.waiting.length || s.threads[charId]!.some((m) => m.pending)) return { ok: false, error: `${p.first} is still answering.` };
  } else if (s.call) {
    endCall(s); // writing to someone hangs up whatever call was open
  }
  let text = body.trim();
  if (!text && attachment) {
    // An attachment can go out with a one-line cover note. It reads as exactly that.
    text = attachment.kind === "quote" ? `Here is the quote: ${money(attachment.monthly)} a month, attached.`
      : attachment.kind === "offer" ? `Here is the offer, attached: ${money(attachment.salary)} a year and ${attachment.equityPct}% equity.`
      : attachment.kind === "metrics" ? "Here are our current numbers, attached."
      : `Would you be willing to introduce me to ${PROFILE_BY_ID[attachment.targetId]?.name ?? "them"}?`;
  }
  if (!text) return { ok: false, error: live ? "Say something first." : "Write something first." };
  if (!live && s.focus <= 0) return { ok: false, error: "You have no time left today. End the day to get more." };
  if (c.type === "candidate" && c.stage === "hired") return { ok: false, error: `${p.first} already works with you.` };

  let att: Attachment | undefined;
  if (attachment) {
    if (attachment.kind === "intro") {
      if (!s.chars[attachment.targetId] || !p.knows.includes(attachment.targetId)) return { ok: false, error: `${p.first} does not know that person.` };
      att = { kind: "intro", targetId: attachment.targetId };
    } else if (attachment.kind === "quote") {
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

  if (live) s.call!.said += 1;
  else {
    s.focus -= 1;
    c.unanswered += 1;
  }
  s.stats.sent += 1;
  c.contacted = true;
  c.lastEmailDay = s.day;
  const msg: Message = {
    id: sel.newId(s, "m"), day: s.day, from: "player", body: text.slice(0, MAX_EMAIL_CHARS), attachment: att, pending: true,
  };
  if (live) msg.live = true;
  s.threads[charId]!.push(msg);
  return { ok: true, messageId: msg.id };
}

// ---------------------------------------------------------------------------
// Calls: the same people and the same rules, without the wait.
//
// Anyone who has written back can be called; investors take calls from founders they have met. A call
// costs one block however long it runs. Each line is read and decided exactly as an email would be,
// and the answer comes at once. An investor meeting can be held this way too: they ask, you answer,
// and they tell you where you stand before you hang up.

/** The most a founder gets to say before the other person has to go. */
export const CALL_LINES = 6;

export type CallCheck = { ok: true; meeting: boolean } | { ok: false; error: string };

export function canCall(s: GameState, charId: string): CallCheck {
  const no = (error: string): CallCheck => ({ ok: false, error });
  if (s.status !== "playing") return no("This run is over.");
  const c = s.chars[charId];
  const p = PROFILE_BY_ID[charId];
  if (!c || !p) return no("Unknown contact.");
  if (s.call?.charId === charId) return no(`You are already talking to ${p.first}.`);
  if (c.blocked) return no(`${p.first} is not taking your calls.`);
  if (s.day < c.mutedUntil) return no(`${p.first} asked for space.`);
  if ((s.calledToday ?? []).includes(charId)) return no(`You have already spoken to ${p.first} today.`);
  let meeting = false;
  if (c.type === "customer") {
    if (c.stage === "cold") return no(`${p.first} has not answered you yet. Write first, or get an introduction.`);
    if (c.stage === "declined" || c.stage === "lost") return no(`${p.first} has made a decision.`);
  } else if (c.type === "candidate") {
    if (c.stage === "cold") return no(`${p.first} has not answered you yet. Write first, or get an introduction.`);
    if (c.stage === "hired") return no(`${p.first} works with you now.`);
    if (c.stage !== "talking") return no(`${p.first} is no longer available.`);
  } else {
    meeting = c.stage === "meeting_set" && c.meetingDay === s.day;
    const met = c.meetingDay > 0 && c.meetingDay <= s.day;
    if (c.stage === "passed") return no(`${p.first} has passed.`);
    if (c.stage === "met" || c.stage === "partner") return no(`${p.first} is deciding. The answer is on its way.`);
    if (!meeting && !(c.stage === "engaged" ? met : ["diligence", "termsheet", "committed"].includes(c.stage))) {
      return no("Investors take calls from founders they have met. Ask for a meeting by email first.");
    }
  }
  if (!meeting && s.focus <= 0) return no("You have no time left today. End the day to get more.");
  return { ok: true, meeting };
}

/** Say something on the call without anything being decided: used when a person speaks first. */
function speak(s: GameState, c: CharState, spec: ReplySpec): Message | null {
  return deliver(s, c, { ...spec, delay: 0 }, undefined, { day: s.day, delivered: [], notes: [], ended: false }, true);
}

export function startCall(s: GameState, charId: string): ActionResult {
  const check = canCall(s, charId);
  if (!check.ok) return check;
  if (s.call) endCall(s); // one call at a time: starting another hangs up the first
  const c = s.chars[charId]!;
  const p = PROFILE_BY_ID[charId]!;
  if (!check.meeting) s.focus -= 1; // a meeting took its block when the day began
  s.calledToday = [...(s.calledToday ?? []), charId];
  c.contacted = true;
  c.lastEmailDay = s.day;
  c.unanswered = 0;
  s.call = { charId, said: 0, meeting: check.meeting, agenda: [], asked: 0, bonus: 0, waiting: [], goodwill: false };
  if (check.meeting) {
    const inv = c as InvestorState;
    inv.stage = "met";
    s.call.agenda = meetingAgenda(s, inv);
    systemLine(s, charId, `You joined your meeting with ${p.first}.`);
    const topic = s.call.agenda[0]!;
    speak(s, c, { intent: "inv_meet_q", reasons: [], facts: { topic }, effects: [{ t: "pending", topic }], delay: 0 });
    return { ok: true };
  }
  systemLine(s, charId, `You called ${p.first}.`);
  const waiting = replyEventFor(s, charId);
  if (waiting && !OPENERS.has(waiting.spec.intent)) {
    // they were about to write to you: now they just tell you
    s.events = s.events.filter((e) => e.id !== waiting.id);
    c.pendingReplyId = null;
    speak(s, c, waiting.spec);
    closeIfOver(s);
  } else {
    speak(s, c, { intent: "any_call_hello", reasons: [], facts: {}, effects: [], delay: 0 });
  }
  return { ok: true };
}

/**
 * Apply the rules to one line said on a call. Nothing is spoken yet: the decision waits in the call
 * until callDeliver says it, so that a model can put it into the person's own spoken words first.
 * Returns the decision as they would plainly say it, or null if they have nothing to say.
 */
export function callDecide(s: GameState, messageId: string, reading: EmailReading): { decision: string; intent: ReplySpec["intent"] } | null {
  const found = findMessage(s, messageId);
  const call = s.call;
  if (!found || !found.msg.pending || !call || call.charId !== found.charId) return null;
  const { charId, msg } = found;
  const c = s.chars[charId]!;
  const trust0 = c.trust;
  msg.reading = reading;
  msg.pending = false;
  const out = decide(s, charId, reading, msg.attachment, {
    live: { first: !call.goodwill, meeting: call.meeting ? call : undefined, question: isListening(s, charId, msg.body, msg.attachment, reading) },
  });
  call.goodwill = true;
  msg.notes = out.notes;
  msg.rapport = Math.round(c.trust - trust0);
  for (const x of out.extra) schedule(s, charId, x, true); // what follows by itself later still takes its time
  let spec = out.spec;
  // someone on the line always says something, unless they have just hung up on you
  if (!spec && !c.blocked) spec = { intent: "any_call_ok", reasons: [], facts: {}, effects: [], delay: 0 };
  if (spec && !TALK.has(spec.intent)) {
    // the same decision twice in one conversation is said briefly the second time, not recited again
    const key = `${spec.intent}|${spec.reasons.join(",")}|${JSON.stringify(spec.facts)}`;
    if (call.last === key && !isBinding(spec)) {
      call.again = (call.again ?? 0) + 1;
      const topic = typeof spec.facts.topic === "string" ? (spec.facts.topic as Topic) : null;
      spec = { ...spec, facts: { ...spec.facts, again: call.again, ...(topic ? { about: topicLabel(topic) } : {}) } };
    } else {
      call.again = 0;
    }
    call.last = key;
  }
  call.waiting = spec ? [spec] : [];
  return spec ? { decision: scriptedReply(s, charId, spec, false, true), intent: spec.intent } : null;
}

/** Spoken lines that are never a decision said for the second time. */
const TALK = new Set<ReplySpec["intent"]>(["any_call_answer", "any_call_hello", "inv_meet_q"]);
/** What someone says, without a model, rather than repeat their last sentence word for word. */
const NO_MORE = ["I don't have more to add to that.", "Really, that is all I have on it."];

/**
 * Is this line a question about the other person's own position? Then it is answered and nothing is
 * decided. A model's reading says what kind of line it was; without one, only questions that touch
 * something the person has a position on count, because the pattern reader cannot tell an answer from a question.
 */
function isListening(s: GameState, charId: string, body: string, att: Attachment | undefined, r: EmailReading): boolean {
  if (att || !isQuestion(body) || r.claims.length > 0) return false;
  if (r.addressedToSystem || r.tone === "hostile") return false;
  if (["intro", "meeting", "job"].includes(r.ask)) return false;
  // "what would you need to see to invest?" asks about their position; "will you invest?" asks for a decision
  if (asksAbout(s, charId, body)) return !(r.source === "claude" && r.ask === "answer");
  if (r.ask === "investment") return false;
  return r.source === "claude" && ["other", "update", "thanks"].includes(r.ask);
}

/** What has been said on the call that is open, oldest first. */
export function callTurns(s: GameState): { who: "founder" | "them"; text: string }[] {
  if (!s.call) return [];
  const t = s.threads[s.call.charId]!;
  let from = t.length;
  while (from > 0 && t[from - 1]!.from !== "system") from--; // back to the line that says the call began
  return t.slice(from).filter((m) => m.live && !m.pending).map((m) => ({ who: m.from === "player" ? "founder" as const : "them" as const, text: m.body }));
}

/** Say what was decided. Pass the model's wording, or nothing for the scripted line. Ends the call when it is over. */
export function callDeliver(s: GameState, text?: string): Message | null {
  const call = s.call;
  if (!call) return null;
  const c = s.chars[call.charId]!;
  const p = PROFILE_BY_ID[call.charId]!;
  const spec = call.waiting.shift();
  let said: Message | null = null;
  if (spec) {
    const mine = [...s.threads[c.id]!].reverse().find((m) => m.from === "player" && m.live);
    const told = mine ? volunteered(s, c.id, mine.body, call.told ?? []) : { text: "", facts: [] };
    const scripted = scriptedReply(s, c.id, spec, false, true);
    // answer what was asked first, then say what was decided
    let line = text ?? [told.text || (spec.intent === "any_call_answer" ? deflection(c.type) : ""), scripted].filter(Boolean).join(" ");
    if (!text) {
      call.told = [...(call.told ?? []), ...told.facts];
      const theirs = s.threads[c.id]!.filter((m) => m.live && m.from === "them").slice(-2).map((m) => m.body);
      if (theirs.includes(line)) line = [NO_MORE.find((x) => !theirs.some((b) => b.startsWith(x))) ?? NO_MORE[0]!, spec.intent === "any_call_answer" ? scripted : ""].filter(Boolean).join(" ");
    }
    said = deliver(s, c, { ...spec, delay: 0 }, line, { day: s.day, delivered: [], notes: [], ended: false }, true);
    if (said && said.meta) said.meta.rewritten = Boolean(text);
  } else if (!c.blocked) {
    systemLine(s, c.id, `${p.first} did not have anything to say to that.`);
  }
  closeIfOver(s);
  return said;
}

/** Headless: say a line and hear the answer, with the pattern reader unless a reading is given. */
export function callLine(s: GameState, charId: string, body: string, attachment?: Attachment, reading?: EmailReading): SendResult {
  const res = sendEmail(s, charId, body, attachment, true);
  if (!res.ok) return res;
  const sent = s.threads[charId]!.find((m) => m.id === res.messageId)!;
  callDecide(s, res.messageId, reading ?? scriptedRead(sent.body, readContext(s, charId)));
  callDeliver(s);
  return res;
}

function closeIfOver(s: GameState): void {
  const call = s.call;
  if (!call) return;
  const c = s.chars[call.charId]!;
  const p = PROFILE_BY_ID[call.charId]!;
  const done =
    c.blocked || s.day < c.mutedUntil ||
    (c.type === "investor" && c.stage === "passed") ||
    (c.type === "customer" && (c.stage === "declined" || c.stage === "lost")) ||
    (c.type === "candidate" && c.stage !== "talking");
  if (done) endCall(s, c.type === "candidate" && c.stage === "hired" ? `${p.first} said yes, and the call ended on a good note.` : `${p.first} ended the call.`);
  else if (call.said >= CALL_LINES && !call.waiting.length) endCall(s, `${p.first} had to go. That was the call.`);
}

/** Hang up. A meeting cut short still gets its answer, later and a little cooler. */
export function endCall(s: GameState, line?: string): void {
  const call = s.call;
  if (!call) return;
  s.call = null;
  const c = s.chars[call.charId]!;
  for (const m of s.threads[call.charId]!) {
    if (m.pending && m.live) {
      m.pending = false; // said as the call ended; nobody heard it
      m.notes = ["The call ended before this was heard."];
    }
  }
  systemLine(s, call.charId, line ?? "You ended the call.");
  if (call.meeting && c.type === "investor" && c.stage === "met" && !c.blocked) {
    const left = call.agenda.length - call.asked;
    if (left > 0) bump(c, -3 * left);
    c.pendingReplyId = schedule(s, c.id, meetingOutcome(s, c, clamp(call.bonus - 0.02 * left, -0.1, 0.1)), true).id;
  }
}

function bump(c: CharState, d: number): void {
  c.trust = clamp(c.trust + d, 0, 100);
}

function isBinding(spec: ReplySpec): boolean {
  return spec.effects.some((e) => ["hire", "pilot", "card", "meeting", "updateCard", "withdrawCard", "block", "intro"].includes(e.t));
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

  let waiting = replyEventFor(s, charId);
  if (waiting && OPENERS.has(waiting.spec.intent)) {
    // you wrote before they did; their opening note is no longer needed
    s.events = s.events.filter((e) => e.id !== waiting!.id);
    c.pendingReplyId = null;
    waiting = null;
  }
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

const OPENERS = new Set(["cus_inbound", "inv_inbound", "can_apply"]);

function deliver(s: GameState, c: CharState, spec: ReplySpec, text: string | undefined, report: DayReport, live = false): Message | null {
  if (c.blocked && spec.intent !== "any_offended") return null;
  if (OPENERS.has(spec.intent) && c.stage !== "cold") return null; // the conversation already started another way
  if (s.round && c.type === "investor" && c.stage !== "committed" && spec.effects.some((e) => e.t === "card" || e.t === "meeting")) {
    // the round is closed: an offer or a meeting that was still on its way is called off
    systemLine(s, c.id, `${PROFILE_BY_ID[c.id]!.first} heard the round had closed and stood down.`);
    if (c.stage !== "passed") c.stage = "engaged";
    return null;
  }
  const p = PROFILE_BY_ID[c.id]!;
  const msg: Message = {
    id: sel.newId(s, "m"), day: s.day, from: "them", body: "", unread: !live,
    meta: { intent: spec.intent, reasons: spec.reasons, facts: spec.facts, rewritten: Boolean(text) },
  };
  if (live) msg.live = true;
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
        s.openRoles = s.openRoles.filter((r) => r !== cand.role); // filled; it can be posted again later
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
      case "intro": {
        const t = s.chars[e.targetId];
        const tp = PROFILE_BY_ID[e.targetId];
        if (t && tp && openToIntro(t)) {
          t.warm = c.id;
          t.trust = clamp(t.trust + 12, 0, 74);
          s.threads[e.targetId]!.push({
            id: sel.newId(s, "m"), day: s.day, from: "system", unread: true,
            body: `${p.first} introduced you to ${tp.first} by email. ${tp.first} is expecting to hear from you.`,
          });
          note(s, `${p.first} introduced you to ${tp.name}.`);
          // An introduction does more than open the door: the other person writes first.
          const via = { via: p.first };
          const opener: ReplySpec = t.type === "customer"
            ? { intent: "cus_inbound", reasons: [], facts: via, effects: [{ t: "stage", stage: "interested" }, { t: "pending", topic: "price" }], delay: 1 }
            : t.type === "investor"
              ? { intent: "inv_inbound", reasons: [], facts: via, effects: [{ t: "stage", stage: "engaged" }, { t: "pending", topic: t.question }], delay: 1 }
              : { intent: "can_apply", reasons: [], facts: { ...via, topic: t.question }, effects: [{ t: "stage", stage: "talking" }, { t: "pending", topic: t.question }], delay: 1 };
          opener.delay = 1 + Math.floor(hashNoise(s.seed, `${t.id}:opener`) * 2);
          t.pendingReplyId = schedule(s, t.id, opener, true).id;
        }
        break;
      }
      case "softpass":
        break;
    }
  }
  // side effects that belong to particular replies
  if (spec.intent === "cus_signed") {
    note(s, `${p.first} signed at ${money((c as CustomerState).price)} a month.`);
    s.events.push({ id: sel.newId(s, "e"), type: "renewal", day: s.day + 30, charId: c.id });
  }
  if (spec.intent === "cus_churned") note(s, `${p.first} at ${p.org} cancelled.`);
  if (spec.intent === "cus_pilot_failed") note(s, `${p.first} ended the pilot.`);
  if (spec.intent === "cus_pilot_issue") (c as CustomerState).issueOpen = true;
  if (spec.intent === "can_gone") note(s, `${p.first} took another job.`);
  if (c.type === "investor") {
    for (const card of Object.values(s.cards)) {
      if (card.from === c.id && card.kind === "termsheet") card.counterPending = false;
    }
  }

  msg.body = text ?? scriptedReply(s, c.id, spec, false, live);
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
      if (s.round) {
        c.stage = "engaged";
        systemLine(s, c.id, `The meeting with ${PROFILE_BY_ID[c.id]!.first} was called off: the round has closed.`);
        return;
      }
      // The meeting is today. It can be held live from the thread; left alone, it happens anyway when the day ends.
      s.meetingToday = true;
      const p = PROFILE_BY_ID[c.id]!;
      systemLine(s, c.id, `Your meeting with ${p.first} is today.`);
      report.notes.push(`Your meeting with ${p.first} is today, and it took one of your blocks. Join it from ${p.first}'s thread to hold it live.`);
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
    case "renewal": {
      // Every month a signed customer decides again. A better product keeps them; a gap they are waiting on loses them.
      const c = s.chars[ev.charId] as CustomerState;
      if (c.stage !== "signed") return;
      const gap = c.needs.find((f) => !s.features[f].shipped);
      // a team looking after more customers than it can loses some of them
      const stretched = Math.max(0, sel.accounts(s) / sel.capacity(s) - 1);
      const leave = clamp(0.11 - 0.13 * s.productQ + (gap ? 0.08 : 0) - (c.trust >= 60 ? 0.02 : 0) + Math.min(0.25, 0.15 * stretched), 0.01, 0.45);
      if (hashNoise(s.seed, `${c.id}:renew:${s.day}`) < leave) {
        const spec: ReplySpec = {
          intent: "cus_churned", reasons: gap ? ["missing_feature"] : ["product_immature"], facts: gap ? { feature: feat(s, gap).ask } : {},
          effects: [{ t: "stage", stage: "lost" }], delay: 0,
        };
        if (c.blocked) c.stage = "lost";
        else deliver(s, c, spec, undefined, report);
        report.notes.push(`${PROFILE_BY_ID[c.id]!.name} cancelled.${stretched > 0.2 && !gap ? " Your team is looking after more customers than it can." : ""}`);
        return;
      }
      s.events.push({ id: sel.newId(s, "e"), type: "renewal", day: s.day + 30, charId: c.id });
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
    case "apply": {
      const c = s.chars[ev.charId] as CandidateState;
      if (c.stage !== "cold" || c.contacted || c.blocked || !s.openRoles.includes(c.role)) return;
      c.warm = "inbound";
      deliver(s, c, {
        intent: "can_apply", reasons: [], facts: { topic: c.question },
        effects: [{ t: "stage", stage: "talking" }, { t: "pending", topic: c.question }], delay: 0,
      }, undefined, report);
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
  if (s.call) endCall(s, "The day ended, and so did the call.");
  if (readPending) for (const { charId, msg } of pendingMessages(s)) processEmail(s, msg.id, readPending(charId, msg.body));
  // A meeting nobody joined live still took place: the result comes by email, as it always did.
  for (const c of sel.investors(s)) {
    if (c.stage !== "meeting_set" || c.meetingDay !== s.day || c.blocked) continue;
    const p = PROFILE_BY_ID[c.id]!;
    c.stage = "met";
    systemLine(s, c.id, `You met ${p.first} for ${p.voiceId === "tessa" ? 20 : p.voiceId === "margo" ? 30 : 45} minutes.`);
    c.pendingReplyId = schedule(s, c.id, meetingOutcome(s, c), true).id;
  }
  s.calledToday = [];

  s.cash += (sel.mrr(s) - sel.burn(s)) / 30;
  build(s, buildPoints(s), report);
  s.day += 1;
  report.day = s.day;

  const designer = sel.hasRole(s, "designer");
  const organic = ((0.02 + 0.1 * s.productQ) / 30) * (designer ? 1.3 : 1) * (s.features.setup.shipped ? 1.5 : 1);
  s.selfServeMrr *= 1 + organic;
  if (s.selfServeMrr < 40 && s.productQ >= 0.28 && hashNoise(s.seed, `selfserve:${s.day}`) < 0.1 + (s.features.setup.shipped ? 0.1 : 0)) {
    // the first few small customers find the product by themselves
    s.selfServeMrr += 40;
    if (s.selfServeMrr < 80) note(s, "Someone you have never spoken to signed up and paid $40.");
  }
  s.focusMax = s.blocksBase + (sel.hasRole(s, "sales") ? 1 : 0);
  s.meetingToday = false;
  inbound(s, report);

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

  // Nothing ends a company except running out of money, or the founder walking away.
  if (s.status === "playing" && s.cash <= 0) {
    s.cash = 0;
    note(s, "The bank account hit zero.");
    finish(s, { kind: "lost", reason: "cash", ...baseEnding(s) });
  }
  if (s.status === "playing") checkMilestones(s, report);
  report.ended = s.status !== "playing";
  return report;
}

const MRR_MARKS = [1_000, 5_000, 10_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000];

/** Things worth remembering. None of them is required, and none of them ends anything. */
export function checkMilestones(s: GameState, report?: DayReport): void {
  const have = new Set(s.milestones.map((m) => m.key));
  const mark = (key: string, text: string) => {
    if (have.has(key)) return;
    have.add(key);
    s.milestones.push({ day: s.day, key, text });
    note(s, `Milestone: ${text}`);
    report?.notes.push(`Milestone: ${text}`);
  };
  const cus = sel.customers(s);
  const signed = cus.filter((c) => c.stage === "signed");
  const mrr = sel.mrr(s);
  if (STARTS.find((x) => x.id === s.start)!.q < 0.3 && s.productQ >= 0.3) mark("usable", "The product is good enough to put in front of a customer.");
  if (s.selfServeMrr >= 40 && STARTS.find((x) => x.id === s.start)!.mrr === 0) mark("first_dollar", "First revenue.");
  if (cus.some((c) => c.stage === "pilot" || c.stage === "signed")) mark("pilot", "First pilot started.");
  if (signed.length >= 1) mark("customer", "First signed customer.");
  if (signed.length >= 10) mark("customers10", "Ten signed customers.");
  if (signed.length >= 25) mark("customers25", "Twenty-five signed customers.");
  if (signed.some((c) => c.segment === "chain")) mark("large", `First ${marketOf(s).large.label.toLowerCase()} customer signed.`);
  if (FEATURE_IDS_ALL.some((f) => s.features[f].shipped)) mark("feature", "First feature shipped.");
  if (FEATURE_IDS_ALL.every((f) => s.features[f].shipped)) mark("features", "Every planned feature has shipped.");
  if (sel.hires(s).length >= 1) mark("hire", "First hire.");
  if (sel.teamSize(s) >= 5) mark("team5", "A team of five.");
  if (!s.job && s.start === "employed") mark("fulltime", "You quit your job to do this full time.");
  if (Object.values(s.cards).some((c) => c.kind === "safe" && c.status === "accepted")) mark("angel", "First outside money.");
  if (s.round) mark("seed", `Seed round closed: ${moneyShort(s.round.amount)} at ${moneyShort(s.round.postMoney)} post-money.`);
  for (const m of MRR_MARKS) if (mrr >= m) mark(`mrr${m}`, `Monthly revenue passed ${moneyShort(m)}.`);
  if (mrr > 0 && mrr >= sel.burn(s) && s.day > 1) mark("alive", "Default alive: revenue covers costs.");
  if (s.day >= 365) mark("year1", "One year in.");
  if (s.day >= 730) mark("year2", "Two years in.");
}
const FEATURE_IDS_ALL: FeatureId[] = ["setup", "review", "export", "multi", "security"];

/** Leave the day job: a full day to work with, and your living costs land on the company. */
export function quitJob(s: GameState): ActionResult {
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (!s.job) return { ok: false, error: "You already work on this full time." };
  s.job = false;
  s.blocksBase = BLOCKS_PER_DAY;
  s.focusMax = s.blocksBase + (sel.hasRole(s, "sales") ? 1 : 0);
  s.focus += BLOCKS_PER_DAY - 2;
  s.baseBurn = FULL_TIME_BURN;
  note(s, `You quit your job. ${s.company} now has to pay your rent.`);
  checkMilestones(s);
  return { ok: true };
}

/** Build points today: the blocks you left unspent, plus what the team adds. */
export function buildPoints(s: GameState): number {
  let pts = Math.max(0, s.focus);
  for (const c of sel.hires(s)) pts += c.role === "engineer" ? Math.round(3 * c.skill) : c.role === "designer" ? 1 : 0;
  return pts;
}

function build(s: GameState, points: number, report: DayReport): void {
  let pts = points;
  if (s.building !== "polish") {
    const id = s.building;
    const f = s.features[id];
    const used = Math.min(pts, FEATURES[id].cost - f.done);
    f.done += used;
    pts -= used;
    if (f.done >= FEATURES[id].cost) {
      f.shipped = true;
      s.building = "polish";
      note(s, `Shipped: ${feat(s, id).name}.`);
      report.notes.push(`You shipped ${feat(s, id).name}. Build time now goes to polish until you pick something else.`);
    }
  }
  if (pts > 0) s.productQ = Math.min(0.92, s.productQ + pts * POLISH_PER_POINT * (sel.hasRole(s, "designer") ? 1.25 : 1));
}

/** People who come to you: buyers who heard about the product, and a fund that noticed the numbers. */
function inbound(s: GameState, report: DayReport): void {
  // A salesperson works the phones for you: with one on the team, leads arrive several times a week.
  // Nobody writes in about a product that is not usable yet.
  const sales = sel.hasRole(s, "sales");
  const p = s.productQ < 0.25 ? 0 : clamp(0.05 + 0.5 * (s.productQ - 0.3) + (s.features.setup.shipped ? 0.05 : 0) + (sales ? 0.22 : 0), 0.03, 0.45);
  if (s.day > 3 && hashNoise(s.seed, `lead:${s.day}`) < p) {
    const open = (c: CustomerState) => c.segment === "independent" && c.stage === "cold" && !c.contacted && !c.warm && c.fit >= 0.45 && !c.blocked;
    let lead = sel.customers(s).find(open);
    if (!lead) {
      // everyone you could have heard from has been heard from: someone new has found you
      const made = mintPeople(s, "customer", "small", "", 1)[0];
      lead = made && open(s.chars[made] as CustomerState) ? (s.chars[made] as CustomerState) : undefined;
    }
    if (lead) {
      s.inbound++;
      lead.warm = "inbound";
      deliver(s, lead, {
        intent: "cus_inbound", reasons: [], facts: {},
        effects: [{ t: "stage", stage: "interested" }, { t: "pending", topic: "price" }], delay: 0,
      }, undefined, report);
      note(s, `${PROFILE_BY_ID[lead.id]!.name} wrote in after hearing about ${s.company}.`);
    }
  }
  const noticed = sel.investors(s).some((c) => c.lead && c.warm === "inbound");
  if (!noticed && !s.round && !s.job && sel.investorMrr(s) >= 1500) {
    const fund = sel.investors(s).filter((c) => c.lead && c.stage === "cold" && !c.contacted && !c.warm && !c.blocked)
      .sort((a, b) => b.thesisFit - a.thesisFit)[0];
    if (fund && fund.thesisFit >= 0.5) {
      fund.warm = "inbound";
      deliver(s, fund, {
        intent: "inv_inbound", reasons: [], facts: {},
        effects: [{ t: "stage", stage: "engaged" }, { t: "pending", topic: "traction" }], delay: 0,
      }, undefined, report);
      note(s, `${PROFILE_BY_ID[fund.id]!.name} wrote in after hearing about your numbers.`);
    }
  }
}

export function setBuilding(s: GameState, what: FeatureId | "polish"): void {
  if (s.status !== "playing") return;
  if (what !== "polish" && s.features[what].shipped) return;
  s.building = what;
}

/** Posting a role takes a block of your day and brings a few applicants over the following week. */
export function openRole(s: GameState, role: CandidateRole): ActionResult {
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (s.openRoles.includes(role)) return { ok: false, error: "That role is already posted." };
  if (s.focus <= 0) return { ok: false, error: "No time left today. End the day first." };
  s.focus -= 1;
  s.openRoles.push(role);
  const waiting = () => sel.candidates(s).filter((c) => c.role === role && c.stage === "cold" && !c.contacted && !c.blocked);
  if (waiting().length < 3) mintPeople(s, "candidate", role, "", 3 - waiting().length); // people who saw the post
  const pool = waiting()
    .sort((a, b) => hashNoise(s.seed, `apply:${a.id}`) - hashNoise(s.seed, `apply:${b.id}`))
    .slice(0, 3);
  pool.forEach((c, i) => {
    s.events.push({ id: sel.newId(s, "e"), type: "apply", day: s.day + 2 + i * 2 + Math.floor(hashNoise(s.seed, `applyday:${c.id}`) * 2), charId: c.id });
  });
  note(s, `You posted the ${ROLE_LABEL[role]} role.`);
  return { ok: true };
}

/** Put the world back the way a saved game left it. Every person is in the save. */
export function restoreWorld(s: GameState): void {
  setPeople(s.people);
}

export const SEARCH_SIZE = 4;

/**
 * Go looking for people who are not in your world yet. It takes a block of your day, and it never
 * runs dry: whoever you look for, wherever, a few new people turn up. They start as strangers.
 */
export function prospect(s: GameState, type: CharState["type"], sub: string, city: string): ActionResult & { ids?: string[] } {
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (s.focus <= 0) return { ok: false, error: "No time left today. End the day first." };
  const place = city.replace(/[^\p{L}\p{N} .,'’-]/gu, "").trim().slice(0, 28);
  s.focus -= 1;
  return { ok: true, ids: mintPeople(s, type, sub, place, SEARCH_SIZE) };
}

/** Bring new people into the world. They did not exist until now, and from now on they always will. */
function mintPeople(s: GameState, type: CharState["type"], sub: string, place: string, n: number): string[] {
  const w = generateWorld(s.seed, marketOf(s), { index: s.searches, type, sub, city: place, n, taken: PROFILES.map((p) => p.name) });
  s.searches += 1;
  // Most strangers know nobody you know. Now and then one of them knows someone in the same trade and town.
  for (const p of w.profiles) {
    const near = PROFILES.filter((o) => o.type === p.type && o.city === p.city && o.id !== p.id);
    if (near.length && hashNoise(s.seed, `tie:${p.id}`) < 0.5) p.knows.push(near[Math.floor(hashNoise(s.seed, `tie2:${p.id}`) * near.length)]!.id);
  }
  registerPeople(w.profiles);
  for (const p of w.profiles) {
    s.people.push(p);
    s.chars[p.id] = w.states[p.id]!;
    s.threads[p.id] = [];
    const c = s.chars[p.id]!;
    if (c.type === "candidate" && c.deadlineDay > 0) {
      c.deadlineDay += s.day;
      s.events.push({ id: sel.newId(s, "e"), type: "deadline_warning", day: c.deadlineDay - 6, charId: c.id });
      s.events.push({ id: sel.newId(s, "e"), type: "deadline", day: c.deadlineDay, charId: c.id });
    }
  }
  return w.profiles.map((p) => p.id);
}

/** People this person knows and could still usefully introduce you to. */
export function introTargets(s: GameState, charId: string): string[] {
  return PROFILE_BY_ID[charId]!.knows.filter((id) => s.chars[id] && openToIntro(s.chars[id]!));
}

/** People you are already talking to who know this person. */
export function pathsTo(s: GameState, targetId: string): string[] {
  return PROFILE_BY_ID[targetId]!.knows.filter((id) => s.chars[id] && canAskIntro(s.chars[id]!));
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export function acceptCard(s: GameState, cardId: string): ActionResult {
  const card = s.cards[cardId];
  if (s.status !== "playing") return { ok: false, error: "This run is over." };
  if (!card || card.status !== "open") return { ok: false, error: "That offer is no longer open." };
  if (s.round) return { ok: false, error: "Your seed round has already closed." };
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
  s.round = { day: s.day, leadId: c.id, amount: card.amount, postMoney: card.postMoney, capTable: cap, stakeValue: cap.founder * card.postMoney };
  systemLine(s, c.id, `You signed the term sheet. The seed round is closed and ${moneyShort(card.amount)} is in the bank.`);
  // One round, one lead: anything else still on the table comes off it.
  for (const other of Object.values(s.cards)) {
    if (other.id !== card.id && other.status === "open") {
      other.status = "withdrawn";
      systemLine(s, other.from, "The round closed with another investor, so this offer is off the table.");
    }
  }
  checkMilestones(s);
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
