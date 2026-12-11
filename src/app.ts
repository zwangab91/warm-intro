// The founder's desk: an inbox, a network to search, and a product to build.
// Everything the player can do goes through the engine; this file only draws state and turns
// clicks into engine calls. Text from players and from Claude is always set with textContent.

import { ORDER, PROFILE_BY_ID, PROFILES, type CharacterProfile } from "./characters.ts";
import { known } from "./discover.ts";
import {
  acceptCard, buildPoints, CALL_LINES, callDecide, callDeliver, callTurns, canCall, counterCard, declineCard, endCall, endDay, FULL_TIME_BURN,
  introTargets, metricsSnapshot, migrateV2, newGame, openRole,
  pathsTo, processEmail, prospect, quitJob, quitRun, rapportPips, readContext, replyEventFor, restoreWorld, ROLE_LABEL, SEARCH_SIZE,
  sendEmail, setBuilding, setReplyText, markRead, startCall, STARTS, unreadCount, type NewGameOptions,
} from "./engine.ts";
import { buildMarket, classifyError, llmRead, llmSpeak, llmWrite, type SampleFn } from "./llm.ts";
import { marketOf } from "./market.ts";
import { feat } from "./product.ts";
import { MAX_EMAIL_CHARS, scriptedRead } from "./reader.ts";
import { canAskIntro, topicLabel } from "./rules.ts";
import * as sel from "./selectors.ts";
import {
  FEATURE_IDS, type Attachment, type CandidateRole, type CandidateState, type Card, type CharState, type CharType,
  type EmailReading, type FeatureId, type GameState, type Message, type StartId,
} from "./types.ts";
import { money, moneyShort, scriptedReply } from "./writer.ts";

const SAVE_KEY = "warm-intro.v3.save";
const ARCHIVE_KEY = "warm-intro.v3.earlier";
// runs saved by the previous version: read once, carried forward, never written to
const OLD_SAVE_KEY = "warm-intro.v2.save";
const OLD_ARCHIVE_KEY = "warm-intro.v2.earlier";

interface Ui {
  sel: string;
  tab: "inbox" | "people" | "product";
  view: "list" | "thread"; // narrow screens show one pane at a time
  coach: boolean;
  mode: "claude" | "scripted";
  drafts: Record<string, string>;
  quote: Record<string, string>;
  salary: Record<string, string>;
  equity: Record<string, string>;
  metrics: Record<string, boolean>;
  intro: Record<string, string>; // per person: who to ask them to introduce you to
  query: string;
  ptype: "all" | CharType;
  find: { type: CharType; sub: string; city: string };
  fresh: string[]; // people found by the last search
  confirm: string | null;
  counter: string | null;
  counterValue: string;
  status: string;
  help: 0 | 1 | 2;
  company: boolean;
  starting: boolean; // the "start a company" sheet is open
  form: { idea: string; company: string; founder: string; start: StartId };
  world: "" | "working" | "failed"; // making a world from the idea
  worldNote: string;
  seenRound: boolean; // the "round closed" sheet has been shown for this run
  jobArmed: boolean;
  callBusy: boolean; // the person on the call is answering
}

interface Earlier { when: string; G: GameState }

let G: GameState;
let ui: Ui;
let sample: SampleFn | null = null;
let llm: "connecting" | "ready" | "off" = "connecting";
let cooldownUntil = 0;
let runGen = 0;
let busy = false;
const jobs = new Set<Promise<unknown>>();
const chain: Record<string, Promise<unknown>> = {};
const rewriteTried = new Set<string>();

// ---------------------------------------------------------------------------
// small DOM helpers

type Kid = Node | string | number | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs?: Record<string, unknown> | null, ...kids: Kid[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = String(v);
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
      else if (k === "value" || k === "checked" || k === "disabled" || k === "hidden" || k === "open" || k === "selected") (el as unknown as Record<string, unknown>)[k] = v;
      else el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) el.append(typeof kid === "number" ? String(kid) : kid);
  return el;
}
const $ = (id: string) => document.getElementById(id)!;
const firstName = () => G.founder.trim().split(/\s+/)[0] || "you";
const wide = () => window.matchMedia("(min-width: 900px)").matches;

function pips(n: number, of: number, label: string): HTMLElement {
  const w = h("span", { class: "pips", role: "img", "aria-label": `${label}: ${n} of ${of}` });
  for (let i = 0; i < of; i++) w.append(h("i", { class: i < n ? "on" : "" }));
  return w;
}

function store(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is a convenience; the run continues without it */ }
}
function fetchStored<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch { return null; }
}
const validRun = (g: unknown): g is GameState => {
  const x = g as GameState;
  return !!x && x.v === 3 && !!x.chars && !!x.threads && !!x.features && Array.isArray(x.people) && x.people.length > 0 &&
    Array.isArray(x.milestones) && x.people.every((p) => !!p && !!x.chars[p.id] && Array.isArray(x.threads[p.id]));
};
const keptUi = () => ({ sel: ui.sel, tab: ui.tab, coach: ui.coach, mode: ui.mode, help: ui.help, seenRound: ui.seenRound });
function save(): void {
  if (ui.starting && G.stats.sent === 0 && G.day <= 1) return; // nothing has been started yet
  store(SAVE_KEY, { G, ui: keptUi() });
}
function earlierRuns(): Earlier[] {
  const list = fetchStored<Earlier[]>(ARCHIVE_KEY);
  return Array.isArray(list) ? list.filter((e) => e && validRun(e.G)) : [];
}
/** A run is never thrown away by starting another: it is set aside, and the last three can be brought back. */
function setAside(g: GameState): void {
  if (g.stats.sent === 0 && g.day <= 1) return;
  const list = earlierRuns().filter((e) => !(e.G.seed === g.seed && e.G.day === g.day && e.G.stats.sent === g.stats.sent));
  list.unshift({ when: new Date().toISOString(), G: g });
  store(ARCHIVE_KEY, list.slice(0, 3));
}

const usingClaude = () => ui.mode === "claude" && llm === "ready" && sample !== null && Date.now() >= cooldownUntil;

function llmFailed(e: unknown): void {
  const kind = classifyError(e);
  if (kind === "permanent") { llm = "off"; sample = null; } else if (kind === "rate_limited") cooldownUntil = Date.now() + 90_000;
  drawRail();
}
function track<T>(p: Promise<T>): Promise<T> {
  jobs.add(p);
  p.finally(() => jobs.delete(p)).catch(() => {});
  return p;
}
/** Wait for emails being read or written, but never hold the game up for long. */
async function settle(ms: number): Promise<void> {
  if (!jobs.size) return;
  await Promise.race([Promise.allSettled([...jobs]), new Promise((r) => setTimeout(r, ms))]);
}

// ---------------------------------------------------------------------------
// labels

function coldLabel(c: CharState): { text: string; tone: "idle" } {
  if (!c.contacted) return { text: c.warm ? "Introduced" : "Not contacted", tone: "idle" };
  return { text: G.threads[c.id]!.some((m) => m.from === "them") ? "Not convinced" : "No reply yet", tone: "idle" };
}

function stageLabel(c: CharState): { text: string; tone: "idle" | "live" | "good" | "bad" } {
  if (c.blocked) return { text: "Stopped replying", tone: "bad" };
  if (c.type === "investor") {
    switch (c.stage) {
      case "cold": return coldLabel(c);
      case "engaged": return { text: c.meetingDay > 0 && c.meetingDay <= G.day ? "Watching" : "Talking", tone: "live" };
      case "meeting_set": return { text: `Meeting day ${c.meetingDay}`, tone: "live" };
      case "met": return { text: "Met, deciding", tone: "live" };
      case "diligence": return { text: "Diligence", tone: "live" };
      case "partner": return { text: "Partner vote", tone: "live" };
      case "termsheet": return { text: "Offer open", tone: "good" };
      case "committed": return { text: "In the round", tone: "good" };
      case "passed": return { text: "Passed", tone: "bad" };
    }
  }
  if (c.type === "customer") {
    switch (c.stage) {
      case "cold": return coldLabel(c);
      case "interested": return { text: "Interested", tone: "live" };
      case "pilot": return { text: c.issueOpen ? "Pilot: problem" : "Pilot", tone: c.issueOpen ? "bad" : "live" };
      case "signed": return { text: `Signed ${money(c.price)}/mo`, tone: "good" };
      case "declined": return { text: "Declined", tone: "bad" };
      case "lost": return { text: "Lost", tone: "bad" };
    }
  }
  const k = c as CandidateState;
  switch (k.stage) {
    case "cold": return coldLabel(k);
    case "talking": return { text: "Talking", tone: "live" };
    case "hired": return { text: "On the team", tone: "good" };
    case "declined": return { text: "Declined", tone: "bad" };
    case "gone": return { text: "Took another job", tone: "bad" };
  }
}

const TYPE_LABEL: Record<CharType, string> = { investor: "Investor", customer: "Customer", candidate: "Candidate" };
const ASK_LABEL: Record<string, string> = {
  intro: "an introduction", meeting: "a request to meet", investment: "an ask for investment", sale: "a sales pitch",
  job: "a job pitch", update: "an update", answer: "an answer to their question", negotiate: "a negotiation",
  thanks: "a thank-you", other: "a general note",
};

function roundSummary(): string {
  const parts: string[] = [];
  if (G.round) {
    return `Seed round closed on day ${G.round.day}: ${moneyShort(G.round.amount)} from ${PROFILE_BY_ID[G.round.leadId]?.org ?? "your lead"} at ${moneyShort(G.round.postMoney)} post-money. You own ${(G.round.capTable.founder * 100).toFixed(1)}%.`;
  }
  if (G.sold > 0) parts.push(`Friends and family own ${(G.sold * 100).toFixed(0)}%`);
  for (const card of Object.values(G.cards)) {
    const who = PROFILE_BY_ID[card.from]!.first;
    if (card.status === "accepted" && card.kind === "safe") parts.push(`${who} in for ${moneyShort(card.amount)}`);
    if (card.status === "open" && card.kind === "termsheet") parts.push(`Term sheet from ${who}, open until day ${card.expiresDay}`);
    if (card.status === "open" && card.kind === "safe") parts.push(`SAFE from ${who}, open until day ${card.expiresDay}`);
  }
  for (const c of sel.investors(G)) {
    if (c.stage === "diligence") parts.push(`${PROFILE_BY_ID[c.id]!.first} in diligence`);
    if (c.stage === "partner") parts.push(`${PROFILE_BY_ID[c.id]!.first} at partner vote`);
  }
  return parts.length ? parts.join(". ") + "." : "No investor yet.";
}

function buildingLabel(): string {
  if (G.building === "polish") return "Polish";
  return `${feat(G, G.building).name} (${G.features[G.building].done}/${feat(G, G.building).cost})`;
}

/** How this person came to know you, or could. */
function connection(id: string): { text: string; via: string[] } {
  const c = G.chars[id]!;
  if (c.warm === "inbound") return { text: "Wrote to you first.", via: [] };
  if (c.warm) return { text: `Introduced by ${PROFILE_BY_ID[c.warm]?.name ?? "a contact"}.`, via: [] };
  const via = c.stage === "cold" ? pathsTo(G, id) : [];
  if (c.contacted) return { text: "You wrote without an introduction.", via };
  return { text: via.length ? "A stranger, but someone you talk to knows them." : "A stranger. Nobody you talk to knows them yet.", via };
}

// ---------------------------------------------------------------------------
// rail: the company at a glance

function stat(label: string, value: string, sub?: string, meter?: number, tone?: string): HTMLElement {
  return h("div", { class: "stat" },
    h("div", { class: "stat-l" }, label),
    h("div", { class: `stat-v ${tone ?? ""}` }, value),
    meter !== undefined && h("div", { class: "meter", "aria-hidden": "true" }, h("i", { style: `width:${Math.round(Math.max(0, Math.min(1, meter)) * 100)}%` })),
    sub && h("div", { class: "stat-s" }, sub),
  );
}

function drawRail(): void {
  const rail = $("rail");
  const over = G.status !== "playing";
  const days = sel.runwayDays(G);
  const longRunway = sel.netBurn(G) <= 0 ? "Profitable" : "Years";
  const pilots = sel.pilotMrr(G);
  const team = sel.hires(G).map((c) => `${PROFILE_BY_ID[c.id]!.first} (${c.role})`);
  const focusPips = h("span", { class: "pips big", role: "img", "aria-label": `${G.focus} of ${G.focusMax} blocks left today` });
  for (let i = 0; i < G.focusMax; i++) focusPips.append(h("i", { class: i < G.focus ? "on" : "" }));
  const pts = buildPoints(G);

  const modeBox = h("div", { class: "mode" });
  if (llm === "off") {
    modeBox.append(h("p", { class: "fine" }, "Replies are scripted in this session. The rules are the same."));
  } else {
    const mk = (m: Ui["mode"], text: string) => h("button", {
      class: `seg ${ui.mode === m ? "on" : ""}`, type: "button", "aria-pressed": ui.mode === m,
      onclick: () => { ui.mode = m; save(); drawRail(); },
    }, text);
    modeBox.append(
      h("div", { class: "stat-l" }, "Characters"),
      h("div", { class: "segs" }, mk("claude", "Claude"), mk("scripted", "Scripted")),
      h("p", { class: "fine" }, ui.mode === "scripted" ? "Pattern reader and scripted replies. Instant and free."
        : llm === "connecting" ? "Connecting to Claude. Scripted until then."
        : Date.now() < cooldownUntil ? "Claude is busy. Scripted for a minute."
        : "Claude reads your emails and words the replies, on your Claude usage. Rules still decide every outcome."),
    );
  }

  rail.replaceChildren(
    h("div", { class: "brand" },
      h("div", { class: "wordmark" }, "Warm Intro"),
      h("div", { class: "co" }, `${G.company} · ${G.founder}`),
    ),
    h("div", { class: "daybox" },
      h("div", { class: "day" }, h("b", null, `Day ${G.day}`), h("span", null, G.day > 60 ? ` · month ${Math.ceil(G.day / 30)}` : "")),
      h("div", { class: "focus" }, focusPips, h("span", null, G.focus === 1 ? "1 block of your day left" : `${G.focus} blocks of your day left`)),
      h("p", { class: "fine blocknote" }, `An email, a meeting or a search takes a block. What is left at the end of the day goes into the product: ${pts} build ${pts === 1 ? "point" : "points"} today, on ${buildingLabel().toLowerCase()}.`),
      h("div", { class: "btns" },
        h("button", { class: "btn primary", type: "button", disabled: over || busy, onclick: () => void advance(false) }, "End day"),
        h("button", { class: "btn", type: "button", disabled: over || busy, title: "Jump ahead to the day the next email arrives", onclick: () => void advance(true) }, "Skip to next mail"),
      ),
      h("p", { class: "status", id: "status", role: "status", "aria-live": "polite" }, ui.status),
      G.job && !over && h("div", { class: "jobbox" },
        h("p", { class: "fine" }, `You still have a job, so your day has ${G.blocksBase} blocks and no investor will lead a round. Quitting gives you ${STARTS[0]!.blocks}, and puts your own costs on the company: ${money(FULL_TIME_BURN)} a month.`),
        ui.jobArmed
          ? h("div", { class: "btns" },
            h("button", { class: "btn primary small", type: "button", onclick: () => { ui.jobArmed = false; act(() => quitJob(G)); } }, "Confirm: quit the job"),
            h("button", { class: "btn small", type: "button", onclick: () => { ui.jobArmed = false; drawRail(); } }, "Not yet"))
          : h("button", { class: "btn small", type: "button", onclick: () => { ui.jobArmed = true; drawRail(); } }, "Quit your job"),
      ),
    ),
    h("button", { class: "btn companytoggle", type: "button", "aria-expanded": ui.company, onclick: () => { ui.company = !ui.company; drawRail(); } },
      ui.company ? "Hide company" : `Company: ${money(G.cash)} · ${days >= 9999 ? longRunway.toLowerCase() : days + " days"} of runway`),
    h("div", { class: `company ${ui.company ? "open" : ""}` },
      h("div", { class: "stats" },
        stat("Cash", money(G.cash), undefined, undefined, days < 30 ? "bad" : ""),
        stat("Runway", days >= 9999 ? longRunway : `${days} days`, undefined, days >= 9999 ? 1 : days / 180, days < 30 ? "bad" : ""),
        stat("Monthly revenue", money(sel.mrr(G)), pilots > 0 ? `${money(pilots)} of it from pilots` : `${sel.payingCustomers(G)} paying customers`),
        stat("Monthly burn", money(sel.burn(G)), team.length ? `You + ${team.slice(0, 4).join(", ")}${team.length > 4 ? ` and ${team.length - 4} more` : ""}` : G.job ? "Servers and tools. Your job pays your rent." : "Just you, rent and servers"),
        stat("Product", `${Math.round(G.productQ * 100)} / 100`, `Building: ${buildingLabel()}`, G.productQ),
        stat("Customers", `${sel.accounts(G)} of ${sel.capacity(G)}`, sel.accounts(G) > sel.capacity(G) ? "More than your team can look after. Some will leave." : `Each person on the team can look after about ${sel.CUSTOMERS_PER_PERSON}.`,
          sel.accounts(G) / Math.max(1, sel.capacity(G)), sel.accounts(G) > sel.capacity(G) ? "bad" : ""),
        stat("Funding", "", roundSummary()),
      ),
      h("div", { class: "journal marks" },
        h("div", { class: "stat-l" }, `Milestones · ${G.milestones.length}`),
        G.milestones.length
          ? h("ol", null, ...G.milestones.slice(-6).reverse().map((m) => h("li", null, h("b", null, `Day ${m.day} `), m.text)))
          : h("p", { class: "fine" }, "Nothing yet. There is no finish line here; these just mark what you have done."),
      ),
      h("div", { class: "journal" },
        h("div", { class: "stat-l" }, "Log"),
        h("ol", null, ...G.journal.slice(-7).reverse().map((j) => h("li", null, h("b", null, `Day ${j.day} `), j.text))),
      ),
      modeBox,
      h("div", { class: "toggles" },
        h("label", { class: "check" },
          h("input", { type: "checkbox", checked: ui.coach, onchange: (e: Event) => { ui.coach = (e.target as HTMLInputElement).checked; save(); drawThread(); } }),
          h("span", null, "Coach notes under my emails")),
        h("button", { class: "link", type: "button", onclick: () => { ui.help = ui.help === 2 ? 0 : 2; ui.view = "thread"; ui.company = false; save(); drawAll(); $("msgs").scrollTop = 0; } }, ui.help === 2 ? "Hide how to play" : "How to play"),
        h("button", { class: "link", type: "button", onclick: () => openStart() }, "Start another company, or bring one back"),
      ),
    ),
  );
}

// ---------------------------------------------------------------------------
// middle column: inbox, people, product

function waitingOnYou(id: string): boolean {
  const t = G.threads[id]!;
  const last = [...t].reverse().find((m) => m.from !== "system");
  const c = G.chars[id]!;
  if (!last || last.from !== "them" || c.blocked) return false;
  const live = c.type === "investor" ? !["passed", "committed"].includes(c.stage)
    : c.type === "customer" ? ["interested", "pilot", "cold"].includes(c.stage) : c.stage === "talking";
  return live && (c.pending !== null || (c.type === "customer" && c.issueOpen) || Object.values(G.cards).some((k) => k.from === id && k.status === "open"));
}

function personRow(id: string, inboxStyle: boolean): HTMLElement {
  const p = PROFILE_BY_ID[id]!;
  const c = G.chars[id]!;
  const t = G.threads[id]!;
  const last = [...t].reverse().find((m) => m.from !== "system") ?? t[t.length - 1];
  const unread = unreadCount(G, id);
  const st = stageLabel(c);
  const conn = connection(id);
  const snippet = inboxStyle && last ? `${last.from === "player" ? "You: " : ""}${last.body.replace(/\s+/g, " ").slice(0, 70)}` : p.tags.join(" · ");
  return h("button", {
    class: `row ${ui.sel === id ? "sel" : ""} ${unread ? "unread" : ""}`, type: "button", "aria-current": ui.sel === id ? "true" : undefined,
    onclick: () => select(id),
  },
    h("span", { class: "row-top" },
      h("span", { class: "row-name" }, p.name),
      unread > 0 ? h("span", { class: "badge", "aria-label": `${unread} unread` }, unread) : ui.fresh.includes(id) && h("span", { class: "pill live" }, "New"),
    ),
    h("span", { class: "row-org" }, `${p.role}, ${p.org}`),
    h("span", { class: "row-snip" }, snippet),
    h("span", { class: "row-foot" },
      inboxStyle && h("span", { class: "pill" }, TYPE_LABEL[p.type]),
      h("span", { class: `pill ${st.tone}` }, st.text),
      waitingOnYou(id) && h("span", { class: "pill you" }, "Your move"),
      !inboxStyle && c.stage === "cold" && !c.warm && conn.via.length > 0 && h("span", { class: "pill path" }, `Via ${PROFILE_BY_ID[conn.via[0]!]!.first}`),
    ),
  );
}

function inboxIds(): string[] {
  const lastDay = (id: string) => { const t = G.threads[id]!; return t.length ? t[t.length - 1]!.day : 0; };
  return ORDER.filter((id) => G.threads[id]!.length > 0)
    .sort((a, b) => (unreadCount(G, b) ? 1 : 0) - (unreadCount(G, a) ? 1 : 0) || lastDay(b) - lastDay(a));
}

function peopleIds(): string[] {
  const q = ui.query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/) : [];
  const score = (id: string) => {
    const c = G.chars[id]!;
    return (ui.fresh.includes(id) ? 8 : 0) + (c.warm && c.stage === "cold" ? 4 : 0) + (c.stage === "cold" && pathsTo(G, id).length ? 2 : 0) + PROFILE_BY_ID[id]!.fitHint * 0;
  };
  return PROFILES.filter((p) => ui.ptype === "all" || p.type === ui.ptype)
    .filter((p) => {
      if (!terms.length) return true;
      const hay = `${p.name} ${p.role} ${p.org} ${p.city} ${p.tags.join(" ")} ${p.about}`.toLowerCase();
      return terms.every((w) => hay.includes(w));
    })
    .map((p) => p.id)
    .sort((a, b) => score(b) - score(a));
}

function subs(type: CharType): [string, string][] {
  const m = marketOf(G);
  if (type === "customer") return [["", `Any of the ${m.buyers} you sell to`], ["small", m.small.label], ["mid", m.mid.label], ["large", m.large.label]];
  if (type === "investor") return [["", "Any investor"], ["angel", "Angels"], ["seed", "Seed funds"]];
  return [["", "Anyone to hire"], ["engineer", "Engineers"], ["sales", "Salespeople"], ["designer", "Designers"]];
}

function finder(): HTMLElement {
  const over = G.status !== "playing";
  const typeSel = h("select", { "aria-label": "Kind of person", onchange: (e: Event) => { ui.find.type = (e.target as HTMLSelectElement).value as CharType; ui.find.sub = ""; drawList(); } },
    ...(["customer", "investor", "candidate"] as CharType[]).map((t) => h("option", { value: t, selected: ui.find.type === t }, `${TYPE_LABEL[t]}s`)));
  const subSel = h("select", { "aria-label": "Which kind", onchange: (e: Event) => { ui.find.sub = (e.target as HTMLSelectElement).value; } },
    ...subs(ui.find.type).map(([v, label]) => h("option", { value: v, selected: ui.find.sub === v }, label)));
  const city = h("input", { type: "text", value: ui.find.city, maxlength: 28, placeholder: "Any city, anywhere", "aria-label": "City", oninput: (e: Event) => { ui.find.city = (e.target as HTMLInputElement).value; } });
  return h("form", {
    class: "finder",
    onsubmit: (e: Event) => {
      e.preventDefault();
      const r = prospect(G, ui.find.type, ui.find.sub, ui.find.city);
      if (!r.ok) return flash(r.error);
      ui.fresh = r.ids ?? [];
      ui.ptype = ui.find.type;
      ui.query = "";
      ui.status = `You spent a block looking and found ${ui.fresh.length} new people. They do not know you.`;
      save();
      drawAll();
      $("list").scrollTop = 0;
    },
  },
    h("div", { class: "stat-l" }, "Look for people you have not found yet"),
    h("div", { class: "finder-row" }, typeSel, subSel),
    h("div", { class: "finder-row" }, city, h("button", { class: "btn", type: "submit", disabled: over || G.focus <= 0 }, "Look (1 block)")),
    h("p", { class: "fine" }, `You know of ${PROFILES.length} people so far. The world does not run out: each search turns up ${SEARCH_SIZE} more, wherever you look.`),
  );
}

function productPane(): HTMLElement {
  const over = G.status !== "playing";
  const asking: Record<string, string[]> = {};
  for (const c of sel.customers(G)) {
    if (!c.contacted && !c.warm) continue;
    if (!["cold", "interested", "pilot"].includes(c.stage)) continue;
    for (const f of c.needs) if (!G.features[f].shipped) (asking[f] ??= []).push(PROFILE_BY_ID[c.id]!.first);
  }
  const card = (id: FeatureId | "polish") => {
    const on = G.building === id;
    if (id === "polish") {
      return h("div", { class: `feat ${on ? "on" : ""}` },
        h("div", { class: "feat-n" }, "Polish"),
        h("p", { class: "fine" }, "Fewer mistakes, fewer rough edges. Raises product quality, which decides whether pilots convert."),
        h("div", { class: "feat-foot" }, h("span", { class: "fine" }, `Quality ${Math.round(G.productQ * 100)} / 100`),
          on ? h("span", { class: "pill you" }, "Building now") : h("button", { class: "btn small", type: "button", disabled: over, onclick: () => { setBuilding(G, "polish"); save(); drawAll(); } }, "Build this")),
      );
    }
    const f = feat(G, id);
    const st = G.features[id];
    return h("div", { class: `feat ${on ? "on" : ""} ${st.shipped ? "done" : ""}` },
      h("div", { class: "feat-n" }, f.name),
      h("p", { class: "fine" }, f.blurb),
      !st.shipped && h("div", { class: "meter", "aria-hidden": "true" }, h("i", { style: `width:${Math.round((st.done / f.cost) * 100)}%` })),
      asking[id]?.length ? h("p", { class: "fine ask" }, `Wanted by ${[...new Set(asking[id])].slice(0, 5).join(", ")}${asking[id]!.length > 5 ? " and others" : ""}.`) : null,
      h("div", { class: "feat-foot" },
        h("span", { class: "fine" }, st.shipped ? "Shipped" : `${st.done} of ${f.cost} build points`),
        st.shipped ? h("span", { class: "pill good" }, "Live") : on ? h("span", { class: "pill you" }, "Building now")
          : h("button", { class: "btn small", type: "button", disabled: over, onclick: () => { setBuilding(G, id); save(); drawAll(); } }, "Build this")),
    );
  };
  const role = (r: CandidateRole, what: string) => {
    const have = sel.hires(G).filter((c) => c.role === r).length;
    const open = G.openRoles.includes(r);
    return h("div", { class: "role" },
      h("div", null, h("b", null, ROLE_LABEL[r].charAt(0).toUpperCase() + ROLE_LABEL[r].slice(1)), h("span", { class: "fine" }, ` ${what}${have ? ` · ${have} on the team` : ""}`)),
      open ? h("span", { class: "pill live" }, "Posted")
        : h("button", { class: "btn small", type: "button", disabled: over || G.focus <= 0, onclick: () => { const res = openRole(G, r); if (!res.ok) return flash(res.error); ui.status = "Role posted. Applicants write in over the next week."; save(); drawAll(); } }, have ? "Post again (1 block)" : "Post (1 block)"),
    );
  };
  const pts = buildPoints(G);
  return h("div", { class: "product" },
    h("p", { class: "fine lead" }, `Build time today: ${pts} ${pts === 1 ? "point" : "points"} if you end the day now. Your unspent blocks count, and so does your team. Customers only get what has shipped; telling one the product does something it does not gets found out in their pilot.`),
    card("polish"), ...FEATURE_IDS.map((id) => card(id)),
    h("h2", { class: "group" }, "Hiring"),
    h("p", { class: "fine lead" }, `Posting a role brings applicants. You can also look for people yourself under People. Every person on the team, whatever their role, can look after about ${sel.CUSTOMERS_PER_PERSON} more customers.`),
    role("engineer", "adds build points every day"),
    role("sales", "brings leads to you and gives you one more block"),
    role("designer", "raises quality and helps small customers sign up alone"),
  );
}

function drawList(): void {
  const list = $("list");
  const unreadTotal = ORDER.reduce((a, id) => a + (unreadCount(G, id) ? 1 : 0), 0);
  const tab = (id: Ui["tab"], label: string) => h("button", {
    class: `tab ${ui.tab === id ? "on" : ""}`, type: "button", role: "tab", "aria-selected": ui.tab === id,
    onclick: () => { ui.tab = id; save(); drawList(); list.scrollTop = 0; },
  }, label);
  const kids: Node[] = [h("div", { class: "tabs", role: "tablist" },
    tab("inbox", unreadTotal ? `Inbox (${unreadTotal})` : "Inbox"), tab("people", "People"), tab("product", "Product"))];
  if (ui.tab === "inbox") {
    const ids = inboxIds();
    for (const id of ids) kids.push(personRow(id, true));
    kids.push(h("p", { class: "fine listnote" }, `${ids.length} of ${PROFILES.length} people have heard from you or written to you. Everyone else is under People.`));
  } else if (ui.tab === "people") {
    const chip = (v: Ui["ptype"], label: string) => h("button", { class: `chipbtn ${ui.ptype === v ? "on" : ""}`, type: "button", "aria-pressed": ui.ptype === v, onclick: () => { ui.ptype = v; drawList(); } }, label);
    kids.push(h("div", { class: "search" },
      h("input", {
        type: "search", id: "q", value: ui.query, placeholder: "Search names, places, businesses, interests", "aria-label": "Search people",
        oninput: (e: Event) => { ui.query = (e.target as HTMLInputElement).value; drawPeopleRows(); },
      }),
      h("div", { class: "chips" }, chip("all", "All"), chip("customer", "Customers"), chip("investor", "Investors"), chip("candidate", "Candidates")),
    ));
    kids.push(finder());
    kids.push(h("div", { id: "people-rows" }));
  } else {
    kids.push(productPane());
  }
  list.replaceChildren(...kids);
  if (ui.tab === "people") drawPeopleRows();
}

function drawPeopleRows(): void {
  const box = document.getElementById("people-rows");
  if (!box) return;
  const ids = peopleIds();
  const shown = ids.slice(0, 40);
  box.replaceChildren(
    ...shown.map((id) => personRow(id, false)),
    ids.length > shown.length ? h("p", { class: "fine listnote" }, `${ids.length - shown.length} more. Narrow the search to see them.`)
      : ids.length === 0 ? h("p", { class: "fine listnote" }, "Nobody you have found matches. Look for more below.") : null as unknown as Node,
  );
}

function select(id: string): void {
  ui.sel = id;
  ui.view = "thread";
  ui.confirm = null;
  ui.counter = null;
  markRead(G, id);
  save();
  drawAll();
  toLatest();
}

// ---------------------------------------------------------------------------
// thread

function attachmentChip(a: Attachment): HTMLElement {
  if (a.kind === "intro") return h("div", { class: "chip" }, h("b", null, "Asked for an introduction "), `to ${PROFILE_BY_ID[a.targetId]?.name ?? "someone"}`);
  if (a.kind === "quote") return h("div", { class: "chip" }, h("b", null, "Quote "), `${money(a.monthly)} a month`);
  if (a.kind === "offer") return h("div", { class: "chip" }, h("b", null, "Job offer "), `${money(a.salary)} a year and ${a.equityPct}% equity`);
  return h("div", { class: "chip" },
    h("b", null, `Metrics snapshot, day ${a.day} `),
    `${money(a.mrr)} monthly revenue${a.pilotMrr > 0 ? ` (${money(a.pilotMrr)} from pilots)` : ""} · ${a.customers} paying · +${a.growthPct}% in 30 days · ${a.runwayMonths >= 99 ? "profitable" : a.runwayMonths + " months of runway"} · team of ${a.team}`);
}

function cardView(card: Card): HTMLElement {
  const p = PROFILE_BY_ID[card.from]!;
  const open = card.status === "open" && G.status === "playing";
  const box = h("div", { class: `ticket ${card.status}` });
  if (card.kind === "termsheet") {
    box.append(
      h("div", { class: "ticket-k" }, `Term sheet · ${p.org}`),
      h("div", { class: "ticket-v" }, h("b", null, moneyShort(card.amount)), " at ", h("b", null, moneyShort(card.postMoney)), " post-money"),
      h("div", { class: "ticket-s" }, `${p.first} would own ${((card.amount / card.postMoney) * 100).toFixed(1)}% and lead the round. Signing closes it.`),
    );
  } else {
    box.append(
      h("div", { class: "ticket-k" }, `SAFE · ${p.name}`),
      h("div", { class: "ticket-v" }, h("b", null, moneyShort(card.amount)), " at a ", h("b", null, moneyShort(card.cap)), " cap"),
      h("div", { class: "ticket-s" }, `About ${((card.amount / card.cap) * 100).toFixed(2)}% of the company. The money arrives two days after you sign.`),
    );
  }
  const state: Record<string, string> = {
    open: `Open until day ${card.expiresDay}`, accepted: "Signed", declined: "You declined", expired: "Expired", withdrawn: "Withdrawn",
  };
  box.append(h("div", { class: "ticket-state" }, state[card.status]!));
  if (!open) return box;

  const actions = h("div", { class: "ticket-actions" });
  if (ui.confirm === `no:${card.id}`) {
    actions.append(
      h("button", { class: "btn primary", type: "button", onclick: () => act(() => declineCard(G, card.id)) }, card.kind === "termsheet" ? `Confirm: turn ${p.first} down for good` : "Confirm: decline the SAFE"),
      h("button", { class: "btn", type: "button", onclick: () => { ui.confirm = null; drawThread(); } }, "Keep it open"),
    );
  } else if (ui.confirm === card.id) {
    actions.append(
      h("button", { class: "btn primary", type: "button", onclick: () => act(() => acceptCard(G, card.id)) }, card.kind === "termsheet" ? "Confirm: sign and close the round" : "Confirm: sign the SAFE"),
      h("button", { class: "btn", type: "button", onclick: () => { ui.confirm = null; drawThread(); } }, "Not yet"),
    );
  } else if (ui.counter === card.id && card.kind === "termsheet") {
    const input = h("input", { type: "text", inputmode: "decimal", value: ui.counterValue, "aria-label": "Post-money valuation in millions of dollars", oninput: (e: Event) => { ui.counterValue = (e.target as HTMLInputElement).value; } });
    actions.append(
      h("form", { class: "counter", onsubmit: (e: Event) => { e.preventDefault(); const v = parseFloat(ui.counterValue.replace(/[^0-9.]/g, "")); ui.counter = null; act(() => counterCard(G, card.id, (v || 0) * 1e6)); } },
        h("label", null, "Ask for $", input, "M post-money"),
        h("button", { class: "btn primary", type: "submit" }, "Send counter"),
        h("button", { class: "btn", type: "button", onclick: () => { ui.counter = null; drawThread(); } }, "Cancel"),
      ),
      h("p", { class: "fine" }, "A higher valuation means you sell less of the company. Ask for too much, or too often, and the offer can be withdrawn."),
    );
  } else {
    actions.append(h("button", { class: "btn primary", type: "button", onclick: () => { ui.confirm = card.id; ui.counter = null; drawThread(); } }, "Sign"));
    if (card.kind === "termsheet") {
      actions.append(h("button", {
        class: "btn", type: "button", disabled: card.counterPending, title: card.counterPending ? "Waiting for their answer to your counter" : undefined,
        onclick: () => { ui.counter = card.id; ui.confirm = null; ui.counterValue = ((card.postMoney * 1.05) / 1e6).toFixed(1); drawThread(); },
      }, card.counterPending ? "Counter sent" : "Counter"));
    }
    actions.append(h("button", { class: "btn quiet", type: "button", onclick: () => { ui.confirm = `no:${card.id}`; ui.counter = null; drawThread(); } }, "Decline"));
  }
  box.append(actions);
  return box;
}

function coachBlock(m: Message): HTMLElement | null {
  if (!ui.coach || !m.reading) return null;
  const r = m.reading;
  const box = h("div", { class: "coach" },
    h("div", { class: "coach-h" }, m.live ? (r.source === "claude" ? "How it was heard (Claude)" : "How it was heard (pattern reader)") : r.source === "claude" ? "How it read (Claude)" : "How it read (pattern reader)"),
    h("div", { class: "coach-r" },
      // a spoken line is not judged on whether it was written for this person: you are already talking to them
      m.live ? null : h("span", null, "Personal ", pips(r.personalization, 3, "Personal touch")),
      h("span", null, "Clear ", pips(r.clarity, 3, "Clarity")),
      h("span", null, `Tone: ${r.tone}`),
      h("span", null, m.live && m.notes?.some((n) => n.includes("answered your question")) ? "Heard as a question" : `Read as ${ASK_LABEL[r.ask] ?? "a general note"}`),
    ),
  );
  if (m.notes?.length) box.append(h("ul", null, ...m.notes.map((n) => h("li", null, n))));
  if (m.rapport) box.append(h("div", { class: `coach-d ${m.rapport > 0 ? "up" : "down"}` }, `Rapport ${m.rapport > 0 ? "+" : "−"}${Math.abs(m.rapport)}`));
  return box;
}

function messageView(m: Message, p: CharacterProfile): HTMLElement {
  if (m.from === "system") return h("div", { class: "sys" }, `Day ${m.day} · ${m.body}`);
  const mine = m.from === "player";
  const card = m.cardId ? G.cards[m.cardId] : undefined;
  return h("article", { class: `msg ${mine ? "mine" : "theirs"}${m.live ? " live" : ""}` },
    h("header", null,
      h("b", null, mine ? G.founder : p.name),
      h("span", null, `Day ${m.day}${m.live ? " · on the call" : ""}${m.pending ? (m.live ? " · listening…" : " · being read…") : ""}${!mine && m.meta?.rewritten ? (m.live ? " · voiced by Claude" : " · worded by Claude") : ""}`),
    ),
    h("div", { class: "body" }, m.body),
    m.attachment && attachmentChip(m.attachment),
    card && cardView(card),
    mine && !m.pending && coachBlock(m),
  );
}

function helpCard(): HTMLElement {
  const m = marketOf(G);
  const what = `${G.company} ${m.oneLiner}.`;
  const have = G.selfServeMrr > 0 ? "A dozen small customers already pay for it." : G.productQ < 0.15 ? "Nothing is built yet." : "There is a rough first version and no customers.";
  if (ui.help === 1) {
    return h("section", { class: "help brief" },
      h("p", null, h("b", null, `${what} `), `${have} There is no finish line: the company lasts as long as the money does, and what you make of it is up to you. ${inboxIds().length} people have written to you, and anyone who has written to you can be called: they answer at once. ${PROFILES.length - inboxIds().length} others have never heard of you, and you can always find more. `,
        h("button", { class: "link", type: "button", onclick: () => { ui.help = 2; save(); drawThread(); $("msgs").scrollTop = 0; } }, "How to play"),
        " ",
        h("button", { class: "link", type: "button", onclick: () => { ui.help = 0; save(); drawThread(); } }, "Hide")),
    );
  }
  return h("section", { class: "help" },
    h("h3", null, "How to play"),
    h("ul", null,
      h("li", null, `You are ${G.founder}, founder of ${G.company}. ${what} ${have}`),
      h("li", null, "Nothing is asked of you and nothing ends the run except an empty bank account. Sign customers, raise money or don't, hire, grow slowly or fast. Milestones in the company panel mark what you have done."),
      h("li", null, `Your day has ${G.blocksBase} blocks. An email, a meeting or a search for new people takes one. Whatever you leave unspent goes into building the product. End the day when you are done; replies come on later days.`),
      h("li", null, `People: the Inbox holds the people you are talking to. Everyone else is under People, where you can search, read profiles to judge who is worth your time, and look for people nobody has shown you yet, in any city. You sell to ${m.buyers} of three sizes: ${m.small.label.toLowerCase()}, ${m.mid.label.toLowerCase()} and ${m.large.label.toLowerCase()}.`),
      h("li", null, "Strangers skip about half of the email they get. Someone who trusts you can introduce you, and then the other person writes to you first. Ask from the compose box of the person you know."),
      h("li", null, `Calls: anyone who has written back can be called, for one block. They answer at once, for up to ${CALL_LINES} things you say. A question about their side of it gets a true answer and decides nothing: what they could pay, what worries them, what they would need, how a pilot is going, whether they would introduce you. Anything else you say is weighed by the same rules as an email. Investors take calls only from founders they have met; on the day of a meeting you can join it and hold it live.`),
      h("li", null, "Product: customers want specific things. Choose what to build under Product. If you tell a customer the product does something it does not, their pilot will show it."),
      h("li", null, `Customers decide again every month. A weak product, a missing feature they need, or a team looking after more than about ${sel.CUSTOMERS_PER_PERSON} customers per person loses them.`),
      h("li", null, "Prices, job offers and your numbers only count as attachments. An attachment can go out without a note. Words alone never move money, and investors check your numbers."),
    ),
    h("button", { class: "link", type: "button", onclick: () => { ui.help = 0; save(); drawThread(); } }, "Got it, hide this"),
  );
}

function drawThread(): void {
  const id = ui.sel;
  const p = PROFILE_BY_ID[id]!;
  const c = G.chars[id]!;
  const st = stageLabel(c);
  const t = G.threads[id]!;
  const conn = connection(id);
  const cc = canCall(G, id);
  const onCall = G.call?.charId === id;
  $("head").replaceChildren(
    h("button", { class: "btn back", type: "button", onclick: () => { ui.view = "list"; drawAll(); } }, "Back"),
    h("div", { class: "head-main" },
      h("h1", null, p.name),
      h("div", { class: "head-sub" }, `${p.role}, ${p.org}`),
    ),
    h("div", { class: "head-side" },
      h("span", { class: `pill ${st.tone}` }, st.text),
      c.contacted && h("span", { class: "rapport" }, "Rapport ", pips(rapportPips(c), 5, "Rapport")),
      G.status === "playing" && (onCall
        ? h("button", { class: "btn small", type: "button", onclick: () => hangUp() }, "Hang up")
        : h("button", { class: `btn small${cc.ok && cc.meeting ? " primary" : ""}${cc.ok ? "" : " cannot"}`, type: "button", title: cc.ok ? "" : cc.error, onclick: () => call(id) },
          cc.ok && cc.meeting ? "Join the meeting" : "Call")),
    ),
  );
  const msgs = $("msgs");
  const stick = msgs.childElementCount > 0 && msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
  const kids: Node[] = [];
  if (ui.help) kids.push(helpCard());
  const via = conn.via.slice(0, 3).map((v, i) => [i ? ", " : "", h("button", { class: "link", type: "button", onclick: () => { ui.intro[v] = id; composeFor = ""; select(v); } }, PROFILE_BY_ID[v]!.name)]).flat();
  kids.push(h("section", { class: "about" },
    h("div", { class: "stat-l" }, `Public profile · ${TYPE_LABEL[p.type]} · ${p.city}`),
    h("p", null, p.about),
    h("p", { class: "tags" }, ...p.tags.map((tag) => h("span", { class: "tag" }, tag))),
    h("p", { class: "fine conn" }, conn.text, conn.via.length ? " Ask for an introduction from " : "", ...via, conn.via.length ? "." : ""),
  ));
  if (!t.length) kids.push(h("p", { class: "empty" }, `You have not written to ${p.first} yet.`));
  for (const m of t) kids.push(messageView(m, p));
  if (onCall) {
    const left = CALL_LINES - G.call!.said;
    kids.push(h("p", { class: "nudge oncall", role: "status" },
      ui.callBusy ? `${p.first} is answering…`
        : G.call!.meeting ? `You are in the meeting. ${p.first} asks; you answer. You can ask ${p.first} things too, ${left} more ${left === 1 ? "line" : "lines"} in all. ${p.first} will tell you where you stand at the end.`
          : `You are on a call with ${p.first}. ${left} more ${left === 1 ? "thing" : "things"} you can say. Asking costs nothing: what they tell you about their own side is true, and nothing is decided until you pitch, answer or attach something.`));
  } else if (cc.ok && cc.meeting) {
    kids.push(h("p", { class: "nudge" }, `Your meeting with ${p.first} is today. `,
      h("button", { class: "link", type: "button", onclick: () => call(id) }, "Join it"),
      " to hold it live, or end the day and it happens without you typing a word."));
  } else if (ui.coach && c.pending && waitingOnYou(id)) {
    kids.push(h("p", { class: "nudge" }, c.pending === "metrics" ? `${p.first} is waiting for a metrics snapshot.` : `${p.first} is waiting to hear about ${topicLabel(c.pending)}.`));
  }
  msgs.replaceChildren(...kids);
  drawComposeState();
  if (stick) msgs.scrollTop = msgs.scrollHeight;
}

function toLatest(): void {
  const pane = $("msgs");
  pane.scrollTop = ui.help && G.day === 1 && G.stats.sent === 0 ? 0 : pane.scrollHeight;
}

// ---------------------------------------------------------------------------
// compose

let composeFor = "";

function grow(ta: HTMLTextAreaElement): void {
  ta.style.height = "auto";
  ta.style.height = `${Math.min(260, Math.max(76, ta.scrollHeight + 2))}px`;
}

function attachmentFor(id: string): { att?: Attachment; error?: string } {
  const c = G.chars[id]!;
  if (ui.intro[id]) return { att: { kind: "intro", targetId: ui.intro[id]! } };
  if (c.type === "customer") {
    const raw = (ui.quote[id] ?? "").replace(/[^0-9.]/g, "");
    if (!raw) return {};
    return { att: { kind: "quote", monthly: parseFloat(raw) } };
  }
  if (c.type === "candidate") {
    const s = (ui.salary[id] ?? "").replace(/[^0-9.kK]/g, "");
    const e = (ui.equity[id] ?? "").replace(/[^0-9.]/g, "");
    if (!s && !e) return {};
    if (!s || !e) return { error: "An offer needs both a salary and an equity percentage." };
    let salary = parseFloat(s);
    if (/k/i.test(s) || salary < 1000) salary *= 1000;
    return { att: { kind: "offer", salary, equityPct: parseFloat(e) } };
  }
  return ui.metrics[id] ? { att: metricsSnapshot(G) } : {};
}

function drawCompose(): void {
  const id = ui.sel;
  composeFor = id;
  const p = PROFILE_BY_ID[id]!;
  const c = G.chars[id]!;
  const box = $("compose");
  const onCall = G.call?.charId === id;
  const ta = h("textarea", {
    id: "draft", rows: onCall ? 2 : 3, maxlength: MAX_EMAIL_CHARS, placeholder: onCall ? `Say something to ${p.first}…` : `Write to ${p.first}…`,
    "aria-label": onCall ? `What you say to ${p.name}` : `Email to ${p.name}`,
    oninput: (e: Event) => { ui.drafts[id] = (e.target as HTMLTextAreaElement).value; grow(e.target as HTMLTextAreaElement); drawComposeState(); },
    onkeydown: (e: KeyboardEvent) => {
      // on a call, Enter says it; in an email, Enter is a new line
      const go = e.key === "Enter" && (e.metaKey || e.ctrlKey || (G.call?.charId === id && !e.shiftKey && !e.isComposing));
      if (go) { e.preventDefault(); void send(); }
    },
  });
  ta.value = ui.drafts[id] ?? "";

  const attach = h("div", { class: "attach" });
  if (c.type === "customer") {
    attach.append(h("label", null, "Attach a quote: $",
      h("input", { type: "text", inputmode: "numeric", class: "num", value: ui.quote[id] ?? "", "aria-label": "Monthly price in dollars", oninput: (e: Event) => { ui.quote[id] = (e.target as HTMLInputElement).value; drawComposeState(); } }),
      " a month"));
  } else if (c.type === "candidate") {
    attach.append(h("label", null, "Attach an offer: $",
      h("input", { type: "text", inputmode: "numeric", class: "num wide", value: ui.salary[id] ?? "", "aria-label": "Yearly salary in dollars", oninput: (e: Event) => { ui.salary[id] = (e.target as HTMLInputElement).value; drawComposeState(); } }),
      " a year and ",
      h("input", { type: "text", inputmode: "decimal", class: "num", value: ui.equity[id] ?? "", "aria-label": "Equity percent", oninput: (e: Event) => { ui.equity[id] = (e.target as HTMLInputElement).value; drawComposeState(); } }),
      "% equity"),
      h("span", { class: "fine", id: "offerhint" }));
  } else {
    const m = metricsSnapshot(G) as Extract<Attachment, { kind: "metrics" }>;
    attach.append(h("label", { class: "check" },
      h("input", { type: "checkbox", checked: ui.metrics[id] ?? false, onchange: (e: Event) => { ui.metrics[id] = (e.target as HTMLInputElement).checked; drawComposeState(); } }),
      h("span", null, `Attach verified metrics (${money(m.mrr)} monthly revenue, ${m.customers} paying, team of ${m.team})`)));
  }
  const targets = canAskIntro(c) ? introTargets(G, id) : [];
  if (targets.length) {
    if (ui.intro[id] && !targets.includes(ui.intro[id]!)) ui.intro[id] = "";
    attach.append(h("label", { class: "introsel" }, "Or ask for an introduction to ",
      h("select", { "aria-label": `People ${p.first} knows`, onchange: (e: Event) => { ui.intro[id] = (e.target as HTMLSelectElement).value; drawComposeState(); } },
        h("option", { value: "" }, "nobody"),
        ...targets.map((tid) => h("option", { value: tid, selected: ui.intro[id] === tid }, `${PROFILE_BY_ID[tid]!.name}, ${PROFILE_BY_ID[tid]!.org}`)))));
  }

  box.replaceChildren(
    h("div", { class: "stripe", "aria-hidden": "true" }),
    h("form", { onsubmit: (e: Event) => { e.preventDefault(); void send(); } },
      ta, attach,
      h("div", { class: "compose-foot" },
        h("span", { class: "fine", id: "composehint" }),
        h("button", { class: "btn primary", type: "submit", id: "sendbtn" }, "Send"),
      ),
    ),
  );
  if (ta.value) grow(ta);
  drawComposeState();
}

function drawComposeState(): void {
  if (composeFor !== ui.sel) return drawCompose();
  const id = ui.sel;
  const c = G.chars[id]!;
  const p = PROFILE_BY_ID[id]!;
  const box = $("compose");
  const hint = document.getElementById("composehint");
  const btn = document.getElementById("sendbtn") as HTMLButtonElement | null;
  if (!hint || !btn) return;
  const over = G.status !== "playing";
  const hired = c.type === "candidate" && c.stage === "hired" && introTargets(G, id).length === 0;
  box.classList.toggle("off", over || hired);
  const hasText = !!(ui.drafts[id] ?? "").trim();
  const { att } = attachmentFor(id);
  const onCall = G.call?.charId === id;
  let msg = G.focus === 1 ? "1 block left today" : `${G.focus} blocks left today`;
  if (!hasText && att) msg += ". It will go out with a one-line note.";
  if (hired) msg = `${p.first} works with you now.`;
  else if (over) msg = "This run is over.";
  else if (onCall) msg = ui.callBusy ? `${p.first} is answering…` : `On the call. Enter says it. Prices, offers and numbers still count only as attachments.`;
  else if (G.focus <= 0) msg = "No time left today. End the day to get more.";
  hint.textContent = msg;
  btn.disabled = over || hired || (onCall ? ui.callBusy : G.focus <= 0) || (!hasText && !att);
  btn.textContent = onCall ? "Say" : att?.kind === "intro" ? "Ask" : "Send";
  const oh = document.getElementById("offerhint");
  if (oh && c.type === "candidate") {
    let salary = parseFloat((ui.salary[id] ?? "").replace(/[^0-9.]/g, ""));
    if (salary && (salary < 1000 || /k/i.test(ui.salary[id] ?? ""))) salary *= 1000;
    oh.textContent = salary ? `Runway with ${p.first} on payroll: ${sel.runwayMonths(G, (salary / 12) * sel.HIRE_OVERHEAD).toFixed(1)} months` : "";
  }
}

/** Start a call, or join today's meeting. If they cannot be called, say why. */
function call(id: string): void {
  const check = canCall(G, id);
  if (!check.ok) return flash(check.error);
  const res = startCall(G, id);
  if (!res.ok) return flash(res.error);
  ui.status = "";
  ui.callBusy = false;
  ui.fresh = ui.fresh.filter((x) => x !== id);
  composeFor = "";
  save();
  drawAll();
  $("msgs").scrollTop = $("msgs").scrollHeight;
  (document.getElementById("draft") as HTMLTextAreaElement | null)?.focus();
}

function hangUp(): void {
  endCall(G);
  ui.callBusy = false;
  composeFor = "";
  save();
  drawAll();
  $("msgs").scrollTop = $("msgs").scrollHeight;
}

/** Say one thing on the call that is open: it is read, the rules decide, and the person answers at once. */
async function say(id: string, typed: string, att: Attachment | undefined): Promise<void> {
  const ctx = readContext(G, id);
  const res = sendEmail(G, id, typed, att, true);
  if (!res.ok) return flash(res.error);
  const body = G.threads[id]!.find((m) => m.id === res.messageId)!.body;
  ui.drafts[id] = "";
  ui.quote[id] = "";
  ui.salary[id] = "";
  ui.equity[id] = "";
  ui.metrics[id] = false;
  ui.intro[id] = "";
  ui.status = "";
  ui.callBusy = true;
  composeFor = "";
  const gen = runGen;
  const still = () => gen === runGen && G.call?.charId === id;
  const job = (async () => {
    let reading: EmailReading = scriptedRead(body, ctx);
    if (usingClaude()) {
      try {
        reading = await llmRead(sample!, body, ctx, id);
      } catch (e) {
        llmFailed(e);
      }
    }
    if (!still()) return;
    const turns = callTurns(G);
    const d = callDecide(G, res.messageId, reading);
    let text: string | null = null;
    if (d && usingClaude()) {
      try {
        text = await llmSpeak(sample!, id, d.decision, known(G, id).map((k) => k.say), turns, body, firstName(), G.company, marketOf(G).oneLiner, d.intent);
      } catch (e) {
        llmFailed(e);
      }
    }
    if (still()) callDeliver(G, text ?? undefined);
  })();
  void track(job.catch(() => {}));
  save();
  drawAll();
  $("msgs").scrollTop = $("msgs").scrollHeight;
  (document.getElementById("draft") as HTMLTextAreaElement | null)?.focus();
  await job.catch(() => {});
  if (gen !== runGen) return;
  ui.callBusy = false;
  composeFor = "";
  save();
  drawAll();
  $("msgs").scrollTop = $("msgs").scrollHeight;
  (document.getElementById("draft") as HTMLTextAreaElement | null)?.focus();
}

async function send(): Promise<void> {
  const id = ui.sel;
  const typed = (ui.drafts[id] ?? "").trim();
  if (G.status !== "playing") return;
  const { att, error } = attachmentFor(id);
  if (error) return flash(error);
  if (!typed && !att) return;
  if (G.call?.charId === id) {
    if (!ui.callBusy) await say(id, typed, att);
    return;
  }
  const ctx = readContext(G, id);
  const res = sendEmail(G, id, typed, att);
  if (!res.ok) return flash(res.error);
  const sent = G.threads[id]!.find((m) => m.id === res.messageId)!;
  const body = sent.body;
  ui.drafts[id] = "";
  ui.quote[id] = "";
  ui.salary[id] = "";
  ui.equity[id] = "";
  ui.metrics[id] = false;
  ui.intro[id] = "";
  ui.status = "";
  ui.fresh = ui.fresh.filter((x) => x !== id);
  composeFor = "";
  const gen = runGen;
  const messageId = res.messageId;

  if (!usingClaude()) {
    processEmail(G, messageId, scriptedRead(body, ctx));
  } else {
    const fn = sample!;
    const job = (chain[id] ?? Promise.resolve()).then(async () => {
      let reading: EmailReading;
      try {
        reading = await llmRead(fn, body, ctx, id);
      } catch (e) {
        llmFailed(e);
        reading = scriptedRead(body, ctx);
      }
      if (gen !== runGen) return;
      processEmail(G, messageId, reading);
      save();
      drawSoft();
      const ev = replyEventFor(G, id);
      if (ev && !ev.text) await reword(ev.id, id, body, gen);
    });
    chain[id] = job.catch(() => {});
    void track(job);
  }
  save();
  drawAll();
  $("msgs").scrollTop = $("msgs").scrollHeight;
  (document.getElementById("draft") as HTMLTextAreaElement | null)?.focus();
}

/** Ask Claude to put a decided reply into the character's own words. The decision does not change. */
async function reword(eventId: string, charId: string, playerEmail: string, gen: number): Promise<void> {
  if (!usingClaude() || rewriteTried.has(eventId)) return;
  rewriteTried.add(eventId);
  const ev = G.events.find((e) => e.id === eventId);
  if (!ev || ev.type !== "reply") return;
  const draft = scriptedReply(G, charId, ev.spec);
  try {
    const text = await llmWrite(sample!, charId, draft, firstName(), G.company, playerEmail, marketOf(G).oneLiner);
    if (gen === runGen && text) setReplyText(G, eventId, text);
  } catch (e) {
    llmFailed(e);
  }
}

// ---------------------------------------------------------------------------
// turns

function flash(text: string): void {
  ui.status = text;
  const el = document.getElementById("status");
  if (el) el.textContent = text;
  const hint = document.getElementById("composehint");
  if (hint) hint.textContent = text;
}

function act(fn: () => { ok: boolean; error?: string }): void {
  const r = fn();
  ui.confirm = null;
  if (!r.ok && r.error) ui.status = r.error;
  save();
  drawAll();
}

function listNames(ids: string[]): string {
  const names = [...new Set(ids)].map((id) => PROFILE_BY_ID[id]!.first);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

async function advance(skip: boolean): Promise<void> {
  if (busy || G.status !== "playing") return;
  busy = true;
  const gen = runGen;
  if (jobs.size) {
    flash("Waiting for today's emails to be read…");
    drawRail();
    await settle(9000);
  }
  if (gen !== runGen) { busy = false; return; }
  const from = G.day;
  const got: string[] = [];
  let extra: string[] = [];
  const mailComing = () => G.events.some((e) => e.type !== "card_expire" && e.type !== "deadline");
  if (skip && !mailComing() && !Object.values(G.threads).some((t) => t.some((m) => m.pending))) {
    busy = false;
    flash("Nothing is on its way to you. Write to someone first.");
    drawRail();
    return;
  }
  for (let i = 0; i < (skip ? 30 : 1); i++) {
    const rep = endDay(G, (charId, body) => scriptedRead(body, readContext(G, charId)));
    for (const d of rep.delivered) got.push(d.charId);
    extra = extra.concat(rep.notes);
    if (rep.ended || got.length || rep.notes.length || !mailComing()) break;
    const lapsing = Object.values(G.cards).find((c) => c.status === "open" && c.expiresDay <= G.day + 1);
    if (lapsing) { extra.push(`The offer from ${PROFILE_BY_ID[lapsing.from]!.first} lapses on day ${lapsing.expiresDay}.`); break; }
  }
  const n = G.day - from;
  const lead = n > 1 ? `${n} days pass. ` : "";
  ui.status = G.status !== "playing" ? "" : got.length ? `${lead}Day ${G.day}: new mail from ${listNames(got)}.` : `${lead}Day ${G.day}: nothing in the inbox.`;
  if (extra.length) ui.status += " " + extra.join(" ");
  if (got.length) ui.tab = "inbox";
  if (got.length && !got.includes(ui.sel) && wide() && !(ui.drafts[ui.sel] ?? "").trim()) ui.sel = got[0]!;
  composeFor = "";
  ui.confirm = null;
  busy = false;
  save();
  drawAll();
  toLatest();
  // Replies the rules have already scheduled by themselves (a decision after a meeting, a partner vote)
  // can be worded by Claude while the days pass. Only a few at a time, and only after the player acted.
  if (usingClaude()) {
    let k = 0;
    for (const ev of G.events) {
      if (ev.type !== "reply" || ev.text || rewriteTried.has(ev.id) || k >= 3) continue;
      k++;
      const lastMine = [...G.threads[ev.charId]!].reverse().find((m) => m.from === "player");
      void track(reword(ev.id, ev.charId, lastMine?.body ?? "", gen));
    }
  }
}

// ---------------------------------------------------------------------------
// sheets: starting a company, a round closing, a company ending

const newSeed = () => Math.floor(Math.random() * 9_000_000) + 1_000_000;
let worldGen = 0;
let worldAbort: AbortController | null = null;
let worldTimer = 0;
let worldSince = 0;

function openStart(): void {
  ui.starting = true;
  ui.world = "";
  ui.worldNote = "";
  ui.form.founder = G.founder;
  drawOverlay();
  (document.getElementById("idea") as HTMLTextAreaElement | null)?.focus();
}

function closeStart(): void {
  cancelWorld();
  ui.starting = false;
  drawOverlay();
}

function cancelWorld(): void {
  worldGen++;
  worldAbort?.abort();
  worldAbort = null;
  window.clearInterval(worldTimer);
  if (ui.world === "working") ui.world = "";
}

/** Ask Claude to turn the idea into a market, then start a run in the world generated from it. */
async function makeWorld(): Promise<void> {
  const f = ui.form;
  const idea = f.idea.trim();
  if (ui.world === "working") return;
  if (idea.split(/\s+/).length < 4) { ui.world = "failed"; ui.worldNote = "Say what the company makes and who pays for it, in a sentence or two."; return drawStartState(); }
  if (!sample || llm !== "ready") return drawStartState();
  const gen = ++worldGen;
  worldAbort = new AbortController();
  ui.world = "working";
  ui.worldNote = "";
  worldSince = Date.now();
  window.clearInterval(worldTimer);
  worldTimer = window.setInterval(drawStartState, 1000);
  drawStartState();
  try {
    const market = await buildMarket(sample, idea, f.company.trim() || "the company", worldAbort.signal);
    if (gen !== worldGen) return;
    window.clearInterval(worldTimer);
    ui.world = "";
    startRun(newSeed(), f.founder, f.company, { market, start: f.start });
  } catch (e) {
    if (gen !== worldGen) return;
    window.clearInterval(worldTimer);
    const kind = classifyError(e);
    if (kind === "permanent") { llm = "off"; sample = null; }
    ui.world = "failed";
    ui.worldNote = kind === "permanent" ? "Claude is not available in this session, so a world cannot be made from your idea here. You can still play the built-in example."
      : kind === "rate_limited" ? "Claude is busy right now. Wait a minute and try again, or play the built-in example."
        : "That did not produce a usable world. Try again, or say the idea another way.";
    drawStartState();
    drawRail();
  }
}

/** Update the start sheet's button and note without touching what the player is typing. */
function drawStartState(): void {
  const go = document.getElementById("startgo") as HTMLButtonElement | null;
  const note = document.getElementById("startnote");
  const cancel = document.getElementById("startcancel") as HTMLButtonElement | null;
  if (!go || !note || !ui.starting) return;
  const working = ui.world === "working";
  go.disabled = working || llm !== "ready";
  go.textContent = working ? "Building the world…" : llm === "connecting" ? "Connecting to Claude…" : "Build this world";
  if (cancel) cancel.hidden = !working;
  note.className = `fine ${ui.world === "failed" ? "warn" : ""}`;
  note.textContent = working
    ? `Claude is working out who buys this, what they need, and who would invest in it or work on it. This usually takes under a minute (${Math.round((Date.now() - worldSince) / 1000)}s).`
    : ui.worldNote ? ui.worldNote
      : llm === "off" ? "Claude is not available in this session, so a world cannot be made from your idea here. You can still play the built-in example."
        : llm === "connecting" ? "Waiting for Claude. The first time, Claude asks whether this page may use it."
          : "Claude turns the idea into a market, on your Claude usage, and every person in the world is then generated from it. Nobody is written in advance.";
}

function startSheet(): HTMLElement {
  const f = ui.form;
  const hasRun = G.stats.sent > 0 || G.day > 1;
  const earlier = earlierRuns();
  const idea = h("textarea", {
    id: "idea", rows: 3, maxlength: 400, "aria-label": "What are you building?",
    placeholder: "For example: software that fills cancelled appointments for dental clinics by texting the waiting list",
    oninput: (e: Event) => {
      f.idea = (e.target as HTMLTextAreaElement).value;
      if (ui.world === "failed" && llm !== "off") { ui.world = ""; ui.worldNote = ""; drawStartState(); }
    },
  });
  idea.value = f.idea;
  const field = (label: string, key: "company" | "founder", max: number, placeholder: string) => h("label", null, h("span", null, label),
    h("input", { type: "text", value: f[key], maxlength: max, placeholder, oninput: (e: Event) => { f[key] = (e.target as HTMLInputElement).value; } }));
  const starts = h("fieldset", { class: "starts" }, h("legend", null, "How do you start?"),
    ...STARTS.map((s) => h("label", { class: "startopt" },
      h("input", { type: "radio", name: "start", value: s.id, checked: f.start === s.id, onchange: () => { f.start = s.id; } }),
      h("span", null, h("b", null, s.name), h("span", { class: "fine" }, ` ${s.blurb}`)))));
  const builtin = () => { cancelWorld(); startRun(newSeed(), f.founder, f.company, { start: f.start }); };
  return h("div", { class: "sheet start", role: "dialog", "aria-modal": "true", "aria-labelledby": "starttitle" },
    h("div", { class: "stripe", "aria-hidden": "true" }),
    h("div", { class: "end-k" }, "Warm Intro"),
    h("h2", { id: "starttitle" }, "Start a company"),
    h("form", { class: "startform", onsubmit: (e: Event) => { e.preventDefault(); void makeWorld(); } },
      h("label", null, h("span", null, "What are you building, and who pays for it?"), idea),
      h("p", { class: "fine" }, "Any idea works if businesses pay for it by the month. The world you play in is made from this."),
      h("div", { class: "pair" }, field("Company name", "company", 30, "Your company"), field("Your name", "founder", 40, "Jordan Avery")),
      starts,
      h("div", { class: "end-actions" },
        h("button", { class: "btn primary", type: "submit", id: "startgo" }, "Build this world"),
        h("button", { class: "btn", type: "button", id: "startcancel", hidden: true, onclick: () => { cancelWorld(); drawStartState(); } }, "Cancel"),
        h("button", { class: "btn quiet", type: "button", onclick: builtin }, "Play the built-in example instead"),
      ),
      h("p", { class: "fine", id: "startnote", role: "status", "aria-live": "polite" }),
      h("p", { class: "fine" }, "The built-in example is a bookkeeping startup for restaurants. It needs no Claude, and ten of its people are hand-written."),
    ),
    (hasRun || earlier.length > 0) && h("div", { class: "earlier" },
      h("div", { class: "stat-l" }, "Your runs"),
      hasRun && h("div", { class: "earlier-row" },
        h("span", null, G.status === "playing"
          ? `${G.company}, day ${G.day}: the run you are in. Starting another sets it aside; it is not deleted.`
          : `${G.company}, day ${G.day}: ended. Starting another keeps it in this list.`),
        h("button", { class: "link", type: "button", onclick: () => closeStart() }, G.status === "playing" ? "Back to it" : "Look at it")),
      ...earlier.map((e, i) => h("div", { class: "earlier-row" },
        h("span", null, `${e.G.company}, day ${e.G.day}, ${e.G.stats.sent} emails${e.G.status !== "playing" ? " (ended)" : ""}`),
        h("button", { class: "link", type: "button", onclick: () => restoreRun(i) }, "Bring back"),
      )),
    ),
  );
}

function capBar(ct: NonNullable<GameState["round"]>["capTable"], leadFirst: string): Node[] {
  const seg = (cls: string, v: number, label: string) => v > 0.0005 ? h("i", { class: cls, style: `flex:${v}`, title: `${label} ${(v * 100).toFixed(1)}%` }) : null;
  return [
    h("div", { class: "cap", role: "img", "aria-label": "Ownership after the round" }, seg("f", ct.founder, "You"), seg("t", ct.team, "Team"), seg("a", ct.angel, "Earlier investors"), seg("l", ct.lead, leadFirst)),
    h("ul", { class: "cap-key" },
      h("li", null, h("i", { class: "f" }), `You ${(ct.founder * 100).toFixed(1)}%`),
      ct.team > 0.0005 && h("li", null, h("i", { class: "t" }), `Team ${(ct.team * 100).toFixed(1)}%`),
      ct.angel > 0.0005 && h("li", null, h("i", { class: "a" }), `Earlier investors ${(ct.angel * 100).toFixed(2)}%`),
      h("li", null, h("i", { class: "l" }), `${leadFirst} ${(ct.lead * 100).toFixed(1)}%`),
    ),
  ];
}

function drawOverlay(): void {
  const end = $("end");
  const sheet = (...kids: Kid[]) => h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "endtitle" }, h("div", { class: "stripe", "aria-hidden": "true" }), ...kids);
  end.classList.toggle("solid", ui.starting && G.stats.sent === 0 && G.day <= 1); // no run behind the sheet yet
  if (ui.starting) {
    end.hidden = false;
    end.replaceChildren(startSheet());
    drawStartState();
    return;
  }
  const e = G.ending;
  if (e) {
    const facts = h("dl", { class: "facts" });
    const row = (k: string, v: string, wideRow = false) => facts.append(h("div", { class: wideRow ? "wide" : "" }, h("dt", null, k), h("dd", null, v)));
    row("Days", String(e.day));
    row("Emails and things said", String(G.stats.sent));
    row("Monthly revenue", money(e.mrr));
    row("Customers", String(e.customers));
    row("Team", e.team.length ? `You, ${e.team.join(", ")}` : "Just you", true);
    const why: Record<string, [string, string]> = {
      cash: ["The bank account hit zero.", "Costs outran revenue before more money came in. Hiring is the fastest way to spend the runway; customers and investors are the ways to extend it."],
      quit: ["You shut the company down.", "Sometimes that is the right call."],
    };
    const [title, body] = why[e.reason] ?? why.quit!;
    end.hidden = false;
    end.replaceChildren(sheet(
      h("div", { class: "end-k" }, `Day ${e.day} · ${G.company} is over`),
      h("h2", { id: "endtitle" }, title),
      h("p", null, body),
      G.milestones.length > 0 && h("p", null, `Along the way: ${G.milestones.map((m) => m.text.replace(/\.$/, "")).slice(-8).join("; ")}.`),
      facts,
      h("div", { class: "end-actions" },
        h("button", { class: "btn primary", type: "button", onclick: () => openStart() }, "Start another company"),
        h("button", { class: "btn quiet", type: "button", onclick: () => { end.hidden = true; } }, "Look at the inbox"),
      ),
    ));
    return;
  }
  if (G.round && !ui.seenRound) {
    const r = G.round;
    const lead = PROFILE_BY_ID[r.leadId];
    const done = () => { ui.seenRound = true; save(); drawOverlay(); };
    end.hidden = false;
    end.replaceChildren(sheet(
      h("div", { class: "end-k" }, `Day ${r.day} · seed round closed`),
      h("h2", { id: "endtitle" }, `${lead?.org ?? "Your lead"} leads. ${moneyShort(r.amount)} at ${moneyShort(r.postMoney)} post-money.`),
      h("p", { class: "end-big" }, "Your stake is worth ", h("b", null, moneyShort(r.stakeValue)), " on paper."),
      ...capBar(r.capTable, lead?.first ?? "Lead"),
      h("p", null, `The money is in the bank and the company goes on. What you do with ${moneyShort(r.amount)} is the next question: it buys time, and people, and every person you hire brings the day it runs out closer.`),
      h("div", { class: "end-actions" }, h("button", { class: "btn primary", type: "button", onclick: done }, "Keep going")),
    ));
    return;
  }
  end.hidden = true;
  end.replaceChildren();
}

// ---------------------------------------------------------------------------
// drawing and boot

function drawSoft(): void {
  drawRail();
  if (ui.tab !== "people" || document.activeElement?.id !== "q") drawList();
  drawThread();
}

function drawAll(): void {
  $("app").dataset.view = ui.view;
  if (!PROFILE_BY_ID[ui.sel]) ui.sel = inboxIds()[0] ?? ORDER[0]!;
  if ((ui.view === "thread" || wide()) && !ui.starting) markRead(G, ui.sel);
  drawRail();
  drawList();
  drawThread();
  drawOverlay();
}

function freshUi(): Partial<Ui> {
  return {
    sel: "", tab: "inbox", view: "list", drafts: {}, quote: {}, salary: {}, equity: {}, metrics: {}, intro: {}, query: "", ptype: "all",
    find: { type: "customer", sub: "", city: "" }, fresh: [], confirm: null, counter: null, company: false,
    starting: false, world: "", worldNote: "", seenRound: false, jobArmed: false, callBusy: false,
  };
}

function startRun(seed: number, founder?: string, company?: string, opts: NewGameOptions = {}): void {
  if (!ui.starting || G.stats.sent > 0 || G.day > 1) setAside(G);
  runGen++;
  rewriteTried.clear();
  G = newGame(seed, founder, company, opts);
  Object.assign(ui, freshUi(), { status: "Day 1: three emails are waiting.", help: 1 });
  composeFor = "";
  save();
  drawAll();
  $("msgs").scrollTop = 0;
}

function restoreRun(index: number): void {
  const list = earlierRuns();
  const pick = list[index];
  if (!pick) return;
  list.splice(index, 1);
  store(ARCHIVE_KEY, list);
  setAside(G);
  runGen++;
  rewriteTried.clear();
  G = pick.G;
  restoreWorld(G);
  Object.assign(ui, freshUi(), { status: `Day ${G.day}. This run is back.`, seenRound: !!G.round });
  composeFor = "";
  save();
  drawAll();
  toLatest();
}

async function connect(): Promise<void> {
  try {
    const c = (window as unknown as { claude?: { use?: (name: string) => Promise<SampleFn | null> } }).claude;
    const s = c?.use ? await c.use("sample") : null;
    if (s) { sample = s; llm = "ready"; } else llm = "off";
  } catch {
    llm = "off";
  }
  drawRail();
  drawStartState();
}

/** Runs saved by the previous version are carried forward once, so nothing is lost when the game changes. */
function carryForward(): { G: GameState; ui: Partial<Ui> } | null {
  if (!fetchStored<Earlier[]>(ARCHIVE_KEY)) {
    const old = fetchStored<{ when: string; G: Record<string, unknown> }[]>(OLD_ARCHIVE_KEY);
    const moved = (Array.isArray(old) ? old : []).map((e) => ({ when: e?.when, G: e ? migrateV2(e.G) : null })).filter((e): e is Earlier => !!e.G && validRun(e.G));
    if (moved.length) store(ARCHIVE_KEY, moved.slice(0, 3));
  }
  const old = fetchStored<{ G: Record<string, unknown>; ui?: Partial<Ui> }>(OLD_SAVE_KEY);
  const g = old ? migrateV2(old.G) : null;
  return g && validRun(g) ? { G: g, ui: { ...(old!.ui ?? {}), seenRound: !!g.round } } : null;
}

export function start(data: { G?: GameState; ui?: Partial<Ui> }): void {
  const stored = fetchStored<{ G: GameState; ui: Partial<Ui> }>(SAVE_KEY);
  const current = data && validRun(data.G) ? { G: data.G, ui: data.ui ?? {} } : stored && validRun(stored.G) ? stored : null;
  const carried = current || stored ? null : carryForward(); // a run from the previous version, opened here for the first time
  const saved = current ?? carried;
  ui = {
    ...(freshUi() as Ui), coach: true, mode: "claude", counterValue: "", status: "Day 1: three emails are waiting.", help: 1,
    form: { idea: "", company: "", founder: "", start: "side" },
  };
  if (saved) {
    G = saved.G;
    restoreWorld(G);
    if (G.call) {
      // the page was closed in the middle of a call: whatever was left hanging is heard and answered plainly
      const left = G.threads[G.call.charId]?.find((m) => m.pending && m.live);
      if (left) callDecide(G, left.id, scriptedRead(left.body, readContext(G, G.call.charId)));
      if (left || G.call.waiting.length) callDeliver(G);
    }
    const keep = saved.ui as Partial<Ui>;
    for (const k of ["sel", "tab", "coach", "mode", "help", "seenRound"] as const) if (keep[k] !== undefined) (ui as unknown as Record<string, unknown>)[k] = keep[k];
    if (![0, 1, 2].includes(ui.help as number)) ui.help = 0;
    if (!["inbox", "people", "product"].includes(ui.tab)) ui.tab = "inbox";
    ui.seenRound = ui.seenRound === true;
    ui.status = G.status === "playing" ? `Day ${G.day}. Welcome back.` : "";
    save();
    // The game has changed since that run began. Show what is new; the run is one click away on the same sheet.
    if (carried) ui.starting = true;
  } else {
    // nothing to come back to: the first thing to do is start a company
    G = newGame(newSeed());
    ui.starting = true;
  }
  drawAll();
  toLatest();
  void connect();
  const hot = (window as unknown as { claude?: { hot?: { snapshot?: (f: () => unknown) => void } } }).claude?.hot;
  hot?.snapshot?.(() => (ui.starting && G.stats.sent === 0 && G.day <= 1 ? {} : { G, ui: keptUi() }));
  (window as unknown as Record<string, unknown>).__warmIntro = { state: () => G, quit: () => { quitRun(G); save(); drawAll(); } };
}
