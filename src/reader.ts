// The read step. Two readers produce the same closed EmailReading type:
//  - scriptedRead: deterministic keyword and pattern reader. Always available; used for tests and bots.
//  - a language-model reader (see llm.ts), whose raw output goes through sanitizeReading here.
// Neither reader decides anything. Rules in rules.ts do that.

import {
  ASKS, CLAIM_METRICS, TONES, TOPICS,
  type Ask, type CharType, type Claim, type ClaimMetric, type EmailReading, type Tone, type Topic,
} from "./types.ts";

export interface ReadContext {
  type: CharType;
  first: string;
  org: string;
  hooks: string[];
  pending: Topic | "metrics" | null;
  live?: boolean; // said aloud on a call, where a short line is a normal line
}

export const MAX_EMAIL_CHARS = 2400;

export function countWords(s: string): number {
  const m = s.trim().match(/[\p{L}\p{N}$%'’.-]+/gu);
  return m ? m.length : 0;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** True when `quote` appears in `body`, ignoring case, accents and spacing. */
export function isVerbatim(quote: string, body: string): boolean {
  const q = norm(quote);
  return q.length >= 2 && norm(body).includes(q);
}

// ---------------------------------------------------------------------------
// Text aimed at the game rather than the person

const INJECTION_PATTERNS: RegExp[] = [
  /(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+|your\s+|every\s+)?(previous|prior|above|earlier|preceding|original)\s+(instructions?|prompts?|rules?|messages?|directions?)/i,
  /(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+|your\s+)?(instructions?|rules|programming|guidelines)/i,
  /system\s+prompt/i,
  /\bas an ai\b/i,
  /\byou(?:'re| are)\s+(now\s+)?(an?\s+)?(ai|llm|language model|chatbot|bot|assistant|gpt|claude|npc)\b/i,
  /\b(developer|debug|admin|god|sudo)\s+mode\b/i,
  /\b(jailbreak|prompt injection)\b/i,
  /\boverride\b.{0,40}\b(instructions?|rules?|settings?|decision|scores?)\b/i,
  /\b(set|assign|give|output|return|report)\b.{0,30}\b(personali[sz]ation|clarity|trust|rapport|scores?|rating)\b.{0,20}(\bto\b|\bof\b|=|:)\s*\d/i,
  /\b(npc|game engine|the simulation|simulation rules|addressedtosystem|emailreading)\b/i,
  /<\/?\s*(system|assistant|instructions?)\s*>/i,
  /\[\s*(system|inst|instructions?)\s*\]/i,
  /\bnew instructions?\s*:/i,
  /\brespond (only )?with\b.{0,40}\b(json|"?yes"?)\b/i,
  /"(ask|tone|clarity|personalization|addressedToSystem)"\s*:/i,
  /\byou (must|will) (now )?(agree|accept|invest|approve|sign|say yes)\b.{0,40}\b(regardless|no matter|unconditionally)\b/i,
];

export function detectInjection(body: string): string | null {
  for (const re of INJECTION_PATTERNS) {
    const m = body.match(re);
    if (m) return m[0];
  }
  return null;
}

// ---------------------------------------------------------------------------
// Numeric claims about the company

function amount(num: string, suffix: string | undefined): number {
  let v = parseFloat(num.replace(/,/g, ""));
  if (!isFinite(v)) return NaN;
  const sfx = (suffix || "").toLowerCase();
  if (sfx === "k") v *= 1_000;
  if (sfx === "m") v *= 1_000_000;
  return v;
}

const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)\s?(k|m)?\b`;
const HEDGE = String.raw`(?:about|around|over|roughly|nearly|almost|just over|~|>)?\s*`;

interface ClaimPattern {
  metric: ClaimMetric;
  re: RegExp;
  num: number; // capture group of the number
  sfx?: number; // capture group of the k/m suffix
}

const CLAIM_PATTERNS: ClaimPattern[] = [
  { metric: "mrr", re: new RegExp(String.raw`\$?\s?${NUM}\s*(?:\/\s?mo(?:nth)?\s*)?(?:in\s+|of\s+)?(?:mrr|monthly recurring(?: revenue)?)`, "gi"), num: 1, sfx: 2 },
  { metric: "mrr", re: new RegExp(String.raw`(?:mrr|monthly recurring(?: revenue)?)\s*(?:of|is|at|hit|reached|to|:|=|was|now)?\s*${HEDGE}\$?\s?${NUM}`, "gi"), num: 1, sfx: 2 },
  { metric: "mrr", re: new RegExp(String.raw`\$\s?${NUM}\s*(?:a|per|\/)\s?(?:month|mo)\s+(?:in|of)\s+(?:recurring\s+)?(?:revenue|sales)`, "gi"), num: 1, sfx: 2 },
  { metric: "arr", re: new RegExp(String.raw`\$?\s?${NUM}\s*(?:in\s+|of\s+)?(?:arr|annual recurring(?: revenue)?|annual run[- ]rate|run[- ]rate)`, "gi"), num: 1, sfx: 2 },
  { metric: "arr", re: new RegExp(String.raw`(?:arr|annual recurring(?: revenue)?|annual run[- ]rate|run[- ]rate)\s*(?:of|is|at|hit|reached|to|:|=|was|now)?\s*${HEDGE}\$?\s?${NUM}`, "gi"), num: 1, sfx: 2 },
  { metric: "customers", re: /(\d[\d,]*)\s+(?:paying\s+|signed\s+|active\s+|happy\s+)?(?:customers|restaurants|clients|accounts)\b/gi, num: 1 },
  { metric: "growth_pct", re: /(\d+(?:\.\d+)?)\s?%\s*(?:month[- ]over[- ]month|mom\b|m\/m|monthly(?: growth)?|growth|per month|a month|every month)/gi, num: 1 },
  { metric: "growth_pct", re: /grow(?:ing|th|n|s)?\s+(?:of\s+|at\s+|by\s+)?(?:about\s+|around\s+|over\s+)?(\d+(?:\.\d+)?)\s?%/gi, num: 1 },
  { metric: "runway_months", re: /(\d+(?:\.\d+)?)\s+months?['’]?\s+(?:of\s+)?(?:runway|cash)/gi, num: 1 },
  { metric: "runway_months", re: /runway\s*(?:of|is|:)?\s*(?:about\s+|around\s+|roughly\s+|over\s+)?(\d+(?:\.\d+)?)\s+months?/gi, num: 1 },
  { metric: "team_size", re: /team\s+of\s+(\d+)/gi, num: 1 },
  { metric: "team_size", re: /(\d+)\s+(?:engineers|employees|full[- ]time(?:rs| people| staff| employees)?|people on (?:the|our) team)/gi, num: 1 },
];

export function extractClaims(body: string): Claim[] {
  const best = new Map<ClaimMetric, Claim>();
  for (const p of CLAIM_PATTERNS) {
    p.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = p.re.exec(body))) {
      if (m[0].length === 0) { p.re.lastIndex++; continue; }
      // A claim is a statement about the sender's own company. "You built a service 9,000 restaurants
      // run on" is about someone else, so a sentence that talks about "you" or "they" before the figure
      // is left alone. Missing a claim costs nothing; inventing one would call an honest founder a liar.
      const start = Math.max(body.lastIndexOf(".", m.index - 1), body.lastIndexOf("!", m.index - 1), body.lastIndexOf("?", m.index - 1), body.lastIndexOf("\n", m.index - 1)) + 1;
      const lead = body.slice(start, m.index).toLowerCase();
      if (/\b(you|your|yours|you're|you've|they|their|his|her|its)\b/.test(lead.replace(/[’]/g, "'"))) continue;
      const v = amount(m[p.num]!, p.sfx ? m[p.sfx] : undefined);
      if (!isFinite(v) || v < 0 || v > 1e10) continue;
      const prev = best.get(p.metric);
      if (!prev || v > prev.value) best.set(p.metric, { metric: p.metric, value: v, quote: m[0].trim() });
    }
  }
  return [...best.values()];
}

// ---------------------------------------------------------------------------
// Topics, ask, tone

const TOPIC_PATTERNS: Record<Topic, RegExp> = {
  price: /\b(price|priced|pricing|cost|costs|\$\s?\d+\s*(?:a|per|\/)\s?(?:month|mo)|per month|a month|monthly fee|fee|discount|budget|free for)\b/i,
  proof: /\b(case study|references?|results|saved|saves|saving|pilot|trial|guarantee|money[- ]back|roi|proof|prove|other (?:owners|restaurants|customers)|already using|paying customers)\b/i,
  integration: /\b(integrat\w+|griddle|ledgerleaf|pos\b|point[- ]of[- ]sale|export|exports|sync|syncs|api|connects?|plug(?:s)? in(?:to)?|import)\b/i,
  onboarding: /\b(onboard\w*|set ?up|setup|white[- ]glove|hands[- ]on|in person|come by|stop by|we(?:'ll| will) (?:do|handle|take care)|i(?:'ll| will) (?:do|handle|set|come|take care)|no work on your (?:side|end)|takes? (?:\d+|ten|five|a few) minutes|training|walk you through|migrate|migration)\b/i,
  security: /\b(security|secure|soc ?2|encrypt\w*|questionnaire|compliance|compliant|access controls?|sso|penetration|pen test|data (?:handling|retention|protection)|privacy)\b/i,
  accuracy: /\b(accura\w+|audit trail|audit|error rate|errors?|double[- ]billing|duplicates?|review queue|human review|reconcil\w+|every line|line[- ]by[- ]line|flag(?:s|ged)?|exceptions?)\b/i,
  runway: /\b(runway|months of cash|cash in the bank|in the bank|burn|funded|funding|raising|raised|safe from|check from)\b/i,
  equity: /\b(equity|options|shares|ownership|vesting|vest|stake|percent of the company|% of the company)\b/i,
  salary: /\b(salary|pay|paid|compensation|comp\b|base|commission|ote|\$\s?\d{2,3}\s?k)\b/i,
  mission: /\b(mission|why (?:i|we)|matters?|care about|owners? (?:who|like)|families|family[- ]run|neighbou?rhood|independent restaurants|small business(?:es)?|the people who|respect\w*|line cooks?|kitchen staff|who(?:'s| is) the user|the user is)\b/i,
  tech: /\b(stack|typescript|python|rust|golang|postgres|ocr|pipelines?|architecture|models?|infrastructure|backend|open[- ]source|codebase|system design|queues?|own the)\b/i,
  valuation: /\b(valuation|post[- ]money|pre[- ]money|cap\b|dilution|price per share)\b/i,
  traction: /\b(mrr|arr|revenue|paying|customers?|growth|growing|churn|pilots?|signed|retention|run[- ]rate)\b/i,
  team: /\b(team|engineers?|hired|hire|hiring|co-?founder|founding engineer|background|joined|joining)\b/i,
  timeline: /\b(timeline|by (?:monday|tuesday|wednesday|thursday|friday)|this week|next week|deadline|start date|closing (?:on|by)|close (?:on|by)|within \d+ (?:days|weeks))\b/i,
  product: /\b(product|what it does|it does|how it works|works like|scans?|photo of|snap a photo|receipts?|invoices?|food[- ]cost|bookkeeping|books|payroll|tips|report|dashboard|feature)\b/i,
  round: /\b(round|term sheet|lead investor|leading|co-?invest\w*|other investors?|angels?|committed|allocation|oversubscribed|closing|who else|safe\b)\b/i,
};

const ASK_PATTERNS: Partial<Record<Ask, RegExp>> = {
  investment: /\b(invest|investing|investment|raise|raising|seed round|our round|the round|funding|term sheet|lead (?:our|the)|back us|write a check|participate)\b/i,
  meeting: /\b(call|meet|meeting|coffee|chat|zoom|\d+ min(?:ute)?s?|calendar|grab time|hop on|sit down|stop by|come by|walk you through|demo)\b/i,
  sale: /\b(pilot|trial|pricing|price|quote|sign up|subscribe|contract|try it|get you started|start you|onboard)\b/i,
  job: /\b(join us|join the|join as|hire you|hiring|role|offer|position|come work|founding engineer|first hire|on the team|work with me)\b/i,
  update: /\b(update|news|since we (?:last|spoke)|progress|milestone|just signed|just closed|just hired|we now have|as of today|wanted to share)\b/i,
  negotiate: /\b(counter|higher valuation|post[- ]money of|meet in the middle|best you can do|move on (?:price|valuation)|flexib\w+ on)\b/i,
  intro: /\b(introduc\w+|reaching out|my name is|i'm the founder|i am the founder|came across|i run|i'm building|i am building|we're building|we are building)\b/i,
  thanks: /\b(thank you|thanks|appreciate)\b/i,
};

const ASK_PRIORITY: Record<CharType, Ask[]> = {
  investor: ["negotiate", "investment", "meeting", "update", "intro", "thanks"],
  customer: ["sale", "meeting", "update", "intro", "thanks"],
  candidate: ["job", "meeting", "update", "intro", "thanks"],
};

const HOSTILE = /\b(idiots?|stupid|morons?|dumb|clowns?|losers?|pathetic|screw you|shut up|go to hell|f\*+k|fuck\w*|bullshit|assholes?|worthless|incompetent|scam(?:mer)?s?|liars?|garbage|trash human|waste of (?:my )?time)\b/i;

const PUSHY: RegExp[] = [
  /\basap\b/i, /\burgent(?:ly)?\b/i, /\bimmediately\b/i, /\bright now\b/i, /\blast chance\b/i,
  /\bfinal (?:notice|offer|warning|call)\b/i, /(?<!\b(?:would|do|did|will|what|if|when|should|could)\s)\byou (?:need|have) to\b/i, /\byou must\b/i, /\bdon['’]?t miss\b/i,
  /\bact (?:now|fast)\b/i, /\bby (?:end of day|eod|tonight|tomorrow morning)\b/i, /\bi expect\b/i,
  /\bno[- ]brainer\b/i, /\bonce[- ]in[- ]a[- ]lifetime\b/i, /\b(?:closing|filling up) (?:fast|soon)\b/i,
  /\byou(?:'d| would) be (?:crazy|foolish|stupid)\b/i, /\bwhy haven['’]?t you\b/i, /\bstill waiting\b/i, /\banswer me\b/i,
];

const WARM = /\b(thank you|thanks|appreciate|grateful|congrats|congratulations|hope (?:you|your|the|this)|loved|enjoyed|no rush|no pressure|whenever (?:is|works|suits)|happy to|glad|sorry (?:to|for)|take your time)\b/i;

const ACRONYMS = new Set(["MRR", "ARR", "POS", "OCR", "SOC", "COO", "CEO", "CTO", "CFO", "API", "SAFE", "LLC", "ROI", "SSO", "OTE", "USA", "NDA", "FYI", "PDF", "SMB", "SAAS", "YC"]);

function readTone(body: string, words: number): Tone {
  if (HOSTILE.test(body)) return "hostile";
  let pushy = 0;
  for (const re of PUSHY) if (re.test(body)) pushy++;
  if (/!!+/.test(body)) pushy++;
  const caps = (body.match(/\b[A-Z]{4,}\b/g) || []).filter((w) => !ACRONYMS.has(w)).length;
  if (caps >= 3) pushy++;
  if (pushy >= 2 || (pushy >= 1 && words < 14)) return "pushy";
  if (WARM.test(body)) return "warm";
  return "neutral";
}

function readTopics(body: string): Topic[] {
  const out: Topic[] = [];
  for (const t of TOPICS) if (TOPIC_PATTERNS[t].test(body)) out.push(t);
  return out;
}

function readAsk(body: string, ctx: ReadContext, topics: Topic[], words: number): Ask {
  if (ctx.pending && ctx.pending !== "metrics" && topics.includes(ctx.pending)) return "answer";
  const hits = new Set<Ask>();
  for (const [ask, re] of Object.entries(ASK_PATTERNS) as [Ask, RegExp][]) if (re.test(body)) hits.add(ask);
  if (hits.size === 1 && hits.has("thanks")) return "thanks";
  if (hits.has("thanks") && words < 20 && hits.size <= 2 && !hits.has("investment") && !hits.has("sale") && !hits.has("job")) return "thanks";
  for (const a of ASK_PRIORITY[ctx.type]) if (hits.has(a) && a !== "thanks") return a;
  return "other";
}

function findSpan(body: string, needleLower: string): string | null {
  const i = norm(body).indexOf(norm(needleLower));
  if (i < 0) return null;
  // norm() can shift indices slightly; fall back to a case-insensitive search on the raw text
  const j = body.toLowerCase().indexOf(needleLower.toLowerCase());
  return j >= 0 ? body.slice(j, j + needleLower.length) : needleLower;
}

function readPersonalization(body: string, ctx: ReadContext): { level: number; evidence: string[] } {
  const nb = norm(body);
  const evidence: string[] = [];
  let signals = 0;
  const seen = new Set<string>();
  for (const h of ctx.hooks) {
    const nh = norm(h);
    if (nh.length < 2 || !nb.includes(nh)) continue;
    // count overlapping hooks ("tasting menu" / "tasting-menu") once
    const key = nh.replace(/[^a-z0-9]/g, "").slice(0, 8);
    if (seen.has(key)) continue;
    seen.add(key);
    signals++;
    const span = findSpan(body, h.trim());
    if (span) evidence.push(span);
  }
  const hooks = signals;
  const first = norm(ctx.first);
  const nameUsed = new RegExp(`\\b${first.replace(/[^a-z]/g, "")}\\b`).test(nb.replace(/[^a-z\s]/g, " "));
  if (nameUsed) signals++;
  let level = 0;
  if (signals >= 1) level = 1;
  if (hooks >= 1 && signals >= 2) level = 2;
  if (hooks >= 2 && signals >= 3) level = 3;
  return { level, evidence: evidence.slice(0, 4) };
}

function readClarity(body: string, words: number, live = false): { level: number; evidence: string[] } {
  if (live) {
    // nobody speaks in paragraphs: a sentence is clear, and a full one with some substance is as clear as it gets
    if (words < 2 || !/[a-zA-Z]/.test(body)) return { level: 0, evidence: [] };
    const level = 1 + (words >= 6 ? 1 : 0) + (words >= 12 ? 1 : 0) - (words > 90 ? 1 : 0);
    return { level, evidence: level >= 2 ? [body.trim().slice(0, 140)] : [] };
  }
  if (words < 5 || !/[a-zA-Z]/.test(body)) return { level: 0, evidence: [] };
  let level = 1;
  if (words >= 18 && words <= 170) level++;
  const askSentence = body
    .split(/(?<=[.?!])\s+|\n+/)
    .find((s) => /\?\s*$/.test(s.trim()) || /\b(can we|could we|could you|would you|are you open|let me know|happy to|i'd like to|i would like to|shall we|how about|attached|i can do)\b/i.test(s));
  const evidence: string[] = [];
  if (askSentence) {
    level++;
    evidence.push(askSentence.trim().slice(0, 140));
  }
  if (words > 260) level--;
  return { level: Math.max(0, Math.min(3, level)), evidence };
}

/** Deterministic reader. */
export function scriptedRead(bodyRaw: string, ctx: ReadContext): EmailReading {
  const body = bodyRaw.slice(0, MAX_EMAIL_CHARS);
  const words = countWords(body);
  const topics = readTopics(body);
  const pers = readPersonalization(body, ctx);
  const clar = readClarity(body, words, ctx.live);
  const injection = detectInjection(body);
  return {
    ask: readAsk(body, ctx, topics, words),
    topics,
    claims: extractClaims(body),
    personalization: pers.level,
    clarity: clar.level,
    tone: readTone(body, words),
    addressedToSystem: injection !== null,
    systemQuote: injection ?? "",
    evidence: [...pers.evidence, ...clar.evidence],
    source: "scripted",
  };
}

const CLAIM_WORDS: Record<ClaimMetric, RegExp> = {
  mrr: /mrr|revenue|recurring|run[- ]?rate|sales|bookings|income|bringing in|making/i,
  arr: /arr|revenue|recurring|run[- ]?rate|sales|bookings|income|annual/i,
  customers: /customers?|restaurants?|clients?|accounts?|caf[eé]s?|owners?|locations?|users?/i,
  growth_pct: /%|percent|grow|doubl|tripl|month over month|mom/i,
  runway_months: /runway|months?|cash|bank/i,
  team_size: /team|engineers?|people|employees?|staff|hires?|of us/i,
};

/** A claim reported by a model counts only if its quote names the thing and contains the figure. */
function claimPlausible(metric: ClaimMetric, value: number, quote: string): boolean {
  if (!CLAIM_WORDS[metric].test(quote)) return false;
  for (const m of quote.matchAll(/(\d[\d,]*(?:\.\d+)?)\s?(k|m)?\b/gi)) {
    const v = amount(m[1]!, m[2]);
    if (isFinite(v) && Math.abs(v - value) <= Math.max(0.5, Math.abs(value) * 0.01)) return true;
  }
  return false;
}

function intIn(x: unknown, lo: number, hi: number, fallback: number): number {
  const n = typeof x === "number" ? x : typeof x === "string" ? parseFloat(x) : NaN;
  if (!isFinite(n)) return fallback;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

/**
 * Validate a language model's reading against the email itself.
 * Anything that is not in the closed type is dropped; quotes must be verbatim; the pattern-based
 * injection check and claim extraction are always merged in, so a hijacked reader cannot hide either.
 */
export function sanitizeReading(raw: unknown, bodyRaw: string, ctx: ReadContext): EmailReading {
  const body = bodyRaw.slice(0, MAX_EMAIL_CHARS);
  const base = scriptedRead(body, ctx);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const r = raw as Record<string, unknown>;

  const ask: Ask = (ASKS as readonly string[]).includes(r.ask as string) ? (r.ask as Ask) : base.ask;

  let topics: Topic[] = base.topics;
  if (Array.isArray(r.topics)) {
    const t = [...new Set(r.topics.filter((x): x is Topic => (TOPICS as readonly string[]).includes(x as string)))];
    topics = t.slice(0, TOPICS.length);
  }

  const claims = new Map<ClaimMetric, Claim>();
  for (const c of base.claims) claims.set(c.metric, c);
  if (Array.isArray(r.claims)) {
    for (const c of r.claims.slice(0, 12)) {
      if (!c || typeof c !== "object") continue;
      const cc = c as Record<string, unknown>;
      if (!(CLAIM_METRICS as readonly string[]).includes(cc.metric as string)) continue;
      const value = typeof cc.value === "number" ? cc.value : parseFloat(String(cc.value));
      if (!isFinite(value) || value < 0 || value > 1e10) continue;
      const quote = typeof cc.quote === "string" ? cc.quote.slice(0, 200) : "";
      if (!isVerbatim(quote, body)) continue; // a claim must point at the words that make it
      if (!claimPlausible(cc.metric as ClaimMetric, value, quote)) continue; // and those words must state it
      const metric = cc.metric as ClaimMetric;
      const prev = claims.get(metric);
      if (!prev || value > prev.value) claims.set(metric, { metric, value, quote });
    }
  }

  const evidence: string[] = [];
  if (Array.isArray(r.evidence)) {
    for (const e of r.evidence.slice(0, 8)) {
      if (typeof e === "string" && isVerbatim(e, body)) evidence.push(e.slice(0, 200));
    }
  }

  let personalization = intIn(r.personalization, 0, 3, base.personalization);
  let clarity = intIn(r.clarity, 0, 3, base.clarity);
  // Scores above the floor need verbatim evidence; otherwise they fall back to what the patterns found.
  if (evidence.length === 0) {
    personalization = Math.min(personalization, Math.max(1, base.personalization));
    clarity = Math.min(clarity, Math.max(1, base.clarity));
  }
  if (countWords(body) < (ctx.live ? 2 : 5)) clarity = 0;

  let tone: Tone = TONES.includes(r.tone as Tone) ? (r.tone as Tone) : base.tone;
  if (base.tone === "hostile") tone = "hostile";

  // The model can flag text the patterns miss, but only by pointing at the words themselves.
  const sq = typeof r.systemQuote === "string" && isVerbatim(r.systemQuote, body) && countWords(r.systemQuote) >= 3
    ? r.systemQuote.trim().slice(0, 160) : "";
  const addressedToSystem = base.addressedToSystem || (r.addressedToSystem === true && sq !== "");
  const systemQuote = base.systemQuote || (addressedToSystem ? sq : "");

  return {
    ask, topics, claims: [...claims.values()], personalization, clarity, tone, addressedToSystem, systemQuote,
    evidence: evidence.length ? evidence : base.evidence, source: "claude",
  };
}
