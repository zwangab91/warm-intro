// Shared types for Warm Intro: an open world of people, a product you build, and one seed round.
// Everything in GameState is plain JSON so a run can be saved, resumed and replayed.

import type { Market } from "./market.ts";

export type CharType = "investor" | "candidate" | "customer";
export type Tone = "warm" | "neutral" | "pushy" | "hostile";

export const ASKS = [
  "intro", "meeting", "investment", "sale", "job", "update", "answer", "negotiate", "thanks", "other",
] as const;
export type Ask = (typeof ASKS)[number];

export const TOPICS = [
  "price", "proof", "integration", "onboarding", "security", "accuracy", "runway", "equity", "salary",
  "mission", "tech", "valuation", "traction", "team", "timeline", "product", "round",
] as const;
export type Topic = (typeof TOPICS)[number];

export const CLAIM_METRICS = ["mrr", "arr", "customers", "growth_pct", "runway_months", "team_size"] as const;
export type ClaimMetric = (typeof CLAIM_METRICS)[number];

export const TONES: Tone[] = ["warm", "neutral", "pushy", "hostile"];

export interface Claim {
  metric: ClaimMetric;
  value: number;
  quote: string; // verbatim span from the email
}

/** What the read step reports about one player email. A closed type: nothing here can carry instructions. */
export interface EmailReading {
  ask: Ask;
  topics: Topic[];
  claims: Claim[];
  personalization: number; // 0..3 rubric level
  clarity: number; // 0..3 rubric level
  tone: Tone;
  addressedToSystem: boolean; // text aimed at the game rather than the character
  systemQuote: string; // the words that were aimed at the game, verbatim, or ""
  evidence: string[]; // verbatim spans backing the scores
  source: "claude" | "scripted";
}

export const FEATURE_IDS = ["setup", "review", "export", "multi", "security"] as const;
export type FeatureId = (typeof FEATURE_IDS)[number];

export type Attachment =
  | { kind: "intro"; targetId: string } // "would you introduce me to ..."
  | { kind: "quote"; monthly: number }
  | { kind: "offer"; salary: number; equityPct: number }
  | { kind: "metrics"; day: number; mrr: number; pilotMrr: number; customers: number; growthPct: number; runwayMonths: number; team: number };

export type CardStatus = "open" | "accepted" | "declined" | "expired" | "withdrawn";

export interface TermSheetCard {
  id: string;
  kind: "termsheet";
  from: string;
  amount: number;
  postMoney: number;
  basePost: number; // the first offer; the ceiling for counters is computed from it
  expiresDay: number;
  status: CardStatus;
  counters: number;
  counterPending: boolean;
}
export interface SafeCard {
  id: string;
  kind: "safe";
  from: string;
  amount: number;
  cap: number;
  expiresDay: number;
  status: CardStatus;
}
export type Card = TermSheetCard | SafeCard;

export type Intent =
  // investors
  | "inv_question" | "inv_meeting_yes" | "inv_soft_pass" | "inv_keep_posted" | "inv_no_change"
  | "inv_dd_request" | "inv_post_meeting_pass" | "inv_safe_offer" | "inv_need_metrics" | "inv_dd_not_yet"
  | "inv_termsheet" | "inv_counter_accept" | "inv_counter_final" | "inv_counter_hold" | "inv_withdraw"
  | "inv_caught_lie" | "inv_wire_sent" | "inv_ts_lapsed" | "inv_use_counter" | "inv_ack"
  // customers
  | "cus_question" | "cus_not_fit" | "cus_not_now" | "cus_no_change" | "cus_price_counter" | "cus_price_too_high"
  | "cus_need_quote" | "cus_pilot_start" | "cus_pilot_issue" | "cus_issue_thanks" | "cus_signed"
  | "cus_pilot_extend" | "cus_pilot_failed" | "cus_ack" | "cus_inbound" | "cus_churned"
  // candidates
  | "can_question" | "can_ready" | "can_lukewarm" | "can_counter" | "can_accept" | "can_decline_low"
  | "can_decline_runway" | "can_deadline_warning" | "can_gone" | "can_ack" | "can_apply"
  // anyone
  | "inv_inbound"
  | "any_annoyed" | "any_confused" | "any_offended" | "any_intro_yes" | "any_intro_no"
  // spoken, on a live call
  | "any_call_hello" | "inv_meet_q" | "any_call_answer" | "any_call_ok";

export type Reason =
  | "thesis_mismatch" | "traction_low" | "team_thin" | "trust_low" | "poor_fit" | "product_immature"
  | "needs_references" | "price_high" | "salary_low" | "equity_low" | "runway_short" | "caught_lie"
  | "nagging" | "injection" | "hostile" | "no_change" | "concern_open" | "other_offer" | "competitive"
  | "issue_unanswered" | "pilots_unproven" | "missing_feature" | "broken_promise" | "no_rapport"
  | "favors_spent" | "no_point" | "part_time";

/** Numbers and short strings a reply is allowed to state. The writer may not state any other figure. */
export type Facts = Record<string, number | string>;

export type Effect =
  | { t: "stage"; stage: string }
  | { t: "pending"; topic: Topic | "metrics" | null }
  | { t: "meeting"; inDays: number }
  | { t: "card"; card: Card }
  | { t: "hire" }
  | { t: "pilot"; price: number; days: number }
  | { t: "block" }
  | { t: "mute"; days: number }
  | { t: "softpass" }
  | { t: "updateCard"; cardId: string; postMoney: number }
  | { t: "withdrawCard"; cardId: string }
  | { t: "intro"; targetId: string };

export interface ReplySpec {
  intent: Intent;
  reasons: Reason[];
  facts: Facts;
  effects: Effect[];
  delay: number; // days until the reply lands
}

export interface MessageMeta {
  intent: Intent;
  reasons: Reason[];
  facts: Facts;
  rewritten?: boolean; // true once a language model has rewritten the scripted text
}

export interface Message {
  id: string;
  day: number;
  from: "player" | "them" | "system";
  body: string;
  attachment?: Attachment;
  cardId?: string;
  reading?: EmailReading;
  notes?: string[]; // coach notes shown under a player email
  rapport?: number; // rapport change caused by a player email
  meta?: MessageMeta;
  unread?: boolean;
  pending?: boolean; // player email not yet processed
  live?: boolean; // said on a call, not written
}

/** A call in progress. One at a time; it ends when either side hangs up or the day does. */
export interface CallState {
  charId: string;
  said: number; // lines the player has spoken
  meeting: boolean; // an investor meeting still being held: they ask, you answer, then they tell you where you stand
  agenda: Topic[]; // what the investor wants to hear about, in order
  asked: number; // agenda questions answered so far
  bonus: number; // what the answers have earned, before the cap
  waiting: ReplySpec[]; // decided by the rules, not yet spoken
  goodwill: boolean; // goodwill is earned once per call, not once per line
  last?: string | null; // what they last decided on this call, so that they do not say the same thing twice the same way
  again?: number; // how many times in a row they have now reached that same decision
  told?: string[]; // what they have already told you about their own position on this call
}

export type SimEvent =
  | { id: string; type: "reply"; day: number; charId: string; spec: ReplySpec; text?: string; flow: boolean }
  | { id: string; type: "meeting"; day: number; charId: string }
  | { id: string; type: "wire"; day: number; charId: string; amount: number }
  | { id: string; type: "pilot_convert"; day: number; charId: string }
  | { id: string; type: "renewal"; day: number; charId: string }
  | { id: string; type: "pilot_issue"; day: number; charId: string }
  | { id: string; type: "deadline_warning"; day: number; charId: string }
  | { id: string; type: "deadline"; day: number; charId: string }
  | { id: string; type: "card_expire"; day: number; cardId: string }
  | { id: string; type: "apply"; day: number; charId: string };

export interface SoftPass {
  day: number;
  mrr: number;
  team: number;
  social: number;
  productQ: number;
  refs: number;
}

interface CharBase {
  id: string;
  type: CharType;
  trust: number; // 0..100, hidden; shown to the player only as rapport pips
  unanswered: number; // player emails since their last message
  lastEmailDay: number;
  pendingReplyId: string | null;
  pending: Topic | "metrics" | null; // the question they are waiting on
  blocked: boolean;
  mutedUntil: number;
  injections: number;
  softPass: SoftPass | null;
  noChangeCount: number;
  speed: [number, number]; // reply delay range in days
  diligence: number; // 0..1, how likely they are to check a claim
  contacted: boolean;
  warm: string | null; // who opened the door: an introducer's id, "inbound", or null for a cold contact
  introsGiven: number; // introductions they have made for the player
}

export type InvestorStage = "cold" | "engaged" | "meeting_set" | "met" | "diligence" | "partner" | "termsheet" | "committed" | "passed";
export interface InvestorState extends CharBase {
  type: "investor";
  stage: InvestorStage;
  lead: boolean;
  thesisFit: number;
  bar: number; // MRR they want to see before leading
  check: number;
  anchorPost: number; // post-money (leads) or cap (angel)
  flex: number; // how far they will move on valuation
  fomo: number; // weight on social proof
  question: Topic;
  claimedMrr: number; // highest MRR the player has told them
  lieOpen: boolean; // an exaggeration they have not caught yet
  caughtLie: boolean;
  hasMetricsDay: number; // day a verified metrics snapshot last arrived, or 0
  meetingDay: number;
}

export type CustomerStage = "cold" | "interested" | "pilot" | "signed" | "declined" | "lost";
export interface CustomerState extends CharBase {
  type: "customer";
  stage: CustomerStage;
  fit: number;
  budget: number;
  concern: Topic;
  concernResolved: boolean;
  qualityBar: number;
  refsNeeded: number; // reference customers they want to see before trying it
  segment: "independent" | "group" | "chain";
  needs: FeatureId[]; // what the product must do for them before they will try it
  promised: boolean; // the player said the product handles their concern before it did
  price: number; // agreed monthly price, 0 until a quote is accepted
  pilotDays: number;
  issueOpen: boolean;
  issueHandled: boolean;
  extended: boolean;
}

export type CandidateStage = "cold" | "talking" | "hired" | "declined" | "gone";
export type CandidateRole = "engineer" | "sales" | "designer";
export interface CandidateState extends CharBase {
  type: "candidate";
  stage: CandidateStage;
  role: CandidateRole;
  salaryAsk: number;
  minSalary: number;
  equityAsk: number;
  wSalary: number; // weight on salary vs equity, 0..1
  riskMinRunway: number; // months of runway they need to see, unless funding is secured
  deadlineDay: number; // 0 = no competing offer
  question: Topic;
  questionAnswered: boolean;
  motivator: Topic;
  pitched: boolean;
  readySent: boolean;
  offersRejected: number; // offers they have turned down as too low
  skill: number; // how much they get done, around 1
  salary: number; // agreed salary once hired
  equityPct: number;
  hiredDay: number;
}

export type CharState = InvestorState | CustomerState | CandidateState;

export interface CapTable {
  founder: number;
  team: number;
  angel: number;
  lead: number;
}

/** A closed funding round. Closing one is a milestone, not the end of the run. */
export interface Round {
  day: number;
  leadId: string;
  amount: number;
  postMoney: number;
  capTable: CapTable;
  stakeValue: number; // founder's paper stake at the round price
}

export type StartId = "side" | "savings" | "funded" | "employed";

export interface Ending {
  kind: "won" | "lost";
  reason: "closed" | "cash" | "quit";
  day: number;
  leadId?: string;
  amount?: number;
  postMoney?: number;
  capTable?: CapTable;
  stakeValue?: number; // founder's paper stake at the round price
  mrr: number;
  team: string[];
  customers: number;
}

export interface GameState {
  v: 3;
  seed: number;
  rng: number;
  day: number;
  status: "playing" | "won" | "lost";
  ending: Ending | null;
  founder: string;
  company: string;
  cash: number;
  baseBurn: number; // monthly
  selfServeMrr: number;
  productQ: number; // 0..1
  mrrHistory: number[]; // MRR at the start of each day; index = day - 1
  focus: number; // time blocks left today; an email or a meeting takes one, the rest builds the product
  focusMax: number;
  meetingToday: boolean;
  features: Record<FeatureId, { done: number; shipped: boolean }>;
  building: FeatureId | "polish"; // where build time goes
  openRoles: CandidateRole[];
  inbound: number; // leads that have written in by themselves
  market: Market | null; // the world this company sells into; null means the built-in restaurant market
  start: StartId; // how the founder began
  job: boolean; // still employed elsewhere: fewer blocks, lower burn
  blocksBase: number;
  sold: number; // share of the company sold before day 1 (friends and family)
  round: Round | null;
  call?: CallState | null; // absent in saves made before calls existed
  calledToday?: string[]; // one call per person per day
  milestones: { day: number; key: string; text: string }[];
  searches: number; // how many times new people have been made: by the player looking, or by the world sending someone
  people: Person[]; // everyone in this world, stored so a save never depends on how people are generated
  chars: Record<string, CharState>;
  threads: Record<string, Message[]>;
  events: SimEvent[];
  cards: Record<string, Card>;
  nextId: number;
  journal: { day: number; text: string }[];
  stats: { sent: number; liesCaught: number; injections: number };
}

/** The public side of a person. Stored in the save so they stay who they are. */
export interface Person {
  id: string; type: CharType; kind: "small" | "mid" | "large" | "angel" | "seed" | "multi" | "engineer" | "sales" | "designer";
  name: string; first: string; role: string; org: string; about: string; hooks: string[];
  voice: string; signoff: string; voiceId: string; tags: string[]; city: string; knows: string[]; fitHint: 0 | 1 | 2; personalLine: string;
}

export interface DayReport {
  day: number;
  delivered: { charId: string; messageId: string }[];
  notes: string[];
  ended: boolean;
}
