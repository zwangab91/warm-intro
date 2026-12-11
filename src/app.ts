// The inbox. Everything the player can do goes through the engine; this file only draws state
// and turns clicks into engine calls. Text from players and from Claude is always set with
// textContent, never parsed as markup.

import { ORDER, PROFILE_BY_ID, type CharacterProfile } from "./characters.ts";
import {
  acceptCard, counterCard, declineCard, endDay, HORIZON, metricsSnapshot, newGame, processEmail, quitRun,
  rapportPips, readContext, replyEventFor, ROLE_LABEL, sendEmail, setReplyText, markRead, unreadCount,
} from "./engine.ts";
import { classifyError, llmRead, llmWrite, type SampleFn } from "./llm.ts";
import { MAX_EMAIL_CHARS, scriptedRead } from "./reader.ts";
import { topicLabel } from "./rules.ts";
import * as sel from "./selectors.ts";
import type {
  Attachment, CandidateState, Card, CharState, CustomerState, EmailReading, GameState, InvestorState, Message,
} from "./types.ts";
import { money, moneyShort, scriptedReply } from "./writer.ts";

const SAVE_KEY = "warm-intro.save.v3";
const ARCHIVE_KEY = "warm-intro.save.v3.earlier"; // runs that a new run replaced; the last three are kept

interface Ui {
  sel: string;
  view: "list" | "thread"; // narrow screens show one pane at a time
  coach: boolean;
  mode: "claude" | "scripted";
  drafts: Record<string, string>;
  quote: Record<string, string>;
  salary: Record<string, string>;
  equity: Record<string, string>;
  metrics: Record<string, boolean>;
  confirm: string | null; // card waiting for a second click
  counter: string | null; // card with the counter box open
  counterValue: string;
  status: string;
  setup: boolean; // new-run form open
  help: 0 | 1 | 2; // hidden, one-paragraph brief, full list
  company: boolean; // narrow screens: company panel open
}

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
      else if (k === "value" || k === "checked" || k === "disabled" || k === "hidden" || k === "open") (el as unknown as Record<string, unknown>)[k] = v;
      else el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  for (const kid of kids) if (kid !== null && kid !== undefined && kid !== false) el.append(typeof kid === "number" ? String(kid) : kid);
  return el;
}
const $ = (id: string) => document.getElementById(id)!;
const firstName = () => G.founder.trim().split(/\s+/)[0] || "you";

function pips(n: number, of: number, label: string): HTMLElement {
  const w = h("span", { class: "pips", role: "img", "aria-label": `${label}: ${n} of ${of}` });
  for (let i = 0; i < of; i++) w.append(h("i", { class: i < n ? "on" : "" }));
  return w;
}

function save(): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ G, ui: { sel: ui.sel, coach: ui.coach, mode: ui.mode, help: ui.help } }));
  } catch { /* storage is a convenience here; the run continues without it */ }
}

const validRun = (g: unknown): g is GameState => {
  const x = g as GameState;
  return !!x && x.v === 1 && !!x.chars && !!x.threads && !!x.stats && ORDER.every((id) => x.chars[id] && Array.isArray(x.threads[id]));
};

function load(): { G: GameState; ui: Partial<Ui> } | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (d && validRun(d.G)) return d;
  } catch { /* fall through to a new run */ }
  return null;
}

interface Earlier { when: string; G: GameState }

function earlierRuns(): Earlier[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((e) => e && validRun(e.G)) : [];
  } catch { return []; }
}

/** A run is never thrown away by starting another: it is set aside, and the last three can be brought back. */
function setAside(g: GameState): void {
  if (g.stats.sent === 0 && g.day <= 1) return; // nothing to lose, and it must not push a real run out of the list
  const list = earlierRuns().filter((e) => !(e.G.seed === g.seed && e.G.day === g.day && e.G.stats.sent === g.stats.sent));
  list.unshift({ when: new Date().toISOString(), G: g });
  // over three, the run with the least played goes first, so a few throwaway starts cannot push out a long run
  while (list.length > 3) {
    let least = list.length - 1;
    for (let i = list.length - 1; i >= 0; i--) {
      const a = list[i]!.G, b = list[least]!.G;
      if (a.day < b.day || (a.day === b.day && a.stats.sent < b.stats.sent)) least = i;
    }
    list.splice(least, 1);
  }
  try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(list)); } catch { /* storage is a convenience */ }
}

const usingClaude = () => ui.mode === "claude" && llm === "ready" && sample !== null && Date.now() >= cooldownUntil;

function llmFailed(e: unknown): void {
  const kind = classifyError(e);
  if (kind === "permanent") {
    llm = "off";
    sample = null;
  } else if (kind === "rate_limited") cooldownUntil = Date.now() + 90_000;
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
  if (!c.contacted) return { text: "Not contacted", tone: "idle" };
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

const ASK_LABEL: Record<string, string> = {
  intro: "an introduction", meeting: "a request to meet", investment: "an ask for investment", sale: "a sales pitch",
  job: "a job pitch", update: "an update", answer: "an answer to their question", negotiate: "a negotiation",
  thanks: "a thank-you", other: "a general note",
};

function roundSummary(): string {
  const parts: string[] = [];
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
  const team = sel.hires(G).map((c) => `${PROFILE_BY_ID[c.id]!.first} (${ROLE_LABEL[c.role].replace("founding ", "").replace("head of ", "").replace("product ", "")})`);
  const focusPips = h("span", { class: "pips big", role: "img", "aria-label": `${G.focus} of ${G.focusMax} emails left today` });
  for (let i = 0; i < G.focusMax; i++) focusPips.append(h("i", { class: i < G.focus ? "on" : "" }));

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
      h("div", { class: "day" }, h("b", null, `Day ${Math.min(G.day, HORIZON)}`), h("span", null, ` of ${HORIZON}`)),
      h("div", { class: "focus" }, focusPips, h("span", null, G.focus === 1 ? "1 email left today" : `${G.focus} emails left today`)),
      h("div", { class: "btns" },
        h("button", { class: "btn primary", type: "button", disabled: over || busy, onclick: () => void advance(false) }, "End day"),
        h("button", { class: "btn", type: "button", disabled: over || busy, title: "Jump ahead to the day the next email arrives", onclick: () => void advance(true) }, "Skip to next mail"),
      ),
      h("p", { class: "status", id: "status", role: "status", "aria-live": "polite" }, ui.status),
    ),
    h("button", { class: "btn companytoggle", type: "button", "aria-expanded": ui.company, onclick: () => { ui.company = !ui.company; drawRail(); } },
      ui.company ? "Hide company" : `Company: ${money(G.cash)} · ${days >= 9999 ? longRunway.toLowerCase() : days + " days"} of runway`),
    h("div", { class: `company ${ui.company ? "open" : ""}` },
      h("div", { class: "stats" },
        stat("Cash", money(G.cash), undefined, undefined, days < 30 ? "bad" : ""),
        stat("Runway", days >= 9999 ? longRunway : `${days} days`, undefined, days >= 9999 ? 1 : days / 180, days < 30 ? "bad" : ""),
        stat("Monthly revenue", money(sel.mrr(G)), pilots > 0 ? `${money(pilots)} of it from pilots` : `${sel.payingCustomers(G)} paying restaurants`),
        stat("Monthly burn", money(sel.burn(G)), team.length ? `You + ${team.join(", ")}` : "Just you, rent and servers"),
        stat("Product", `${Math.round(G.productQ * 100)} / 100`, sel.hasRole(G, "engineer") ? "Improving fast with an engineer" : "Improving slowly without an engineer", G.productQ),
        stat("Round", "", roundSummary()),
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
        h("button", { class: "link", type: "button", onclick: () => { ui.setup = !ui.setup; drawRail(); } }, "New run"),
      ),
      ui.setup && setupForm(),
    ),
  );
}

function setupForm(): HTMLElement {
  const founder = h("input", { type: "text", value: G.founder, maxlength: 40, "aria-label": "Your name" });
  const company = h("input", { type: "text", value: G.company, maxlength: 30, "aria-label": "Company name" });
  const seed = h("input", { type: "text", inputmode: "numeric", value: String(Math.floor(Math.random() * 90000) + 10000), "aria-label": "Seed" });
  const earlier = earlierRuns();
  return h("form", {
    class: "setup",
    onsubmit: (e: Event) => {
      e.preventDefault();
      startRun(parseInt(seed.value.replace(/\D/g, ""), 10) || 1, founder.value, company.value);
    },
  },
    h("label", null, h("span", null, "Your name"), founder),
    h("label", null, h("span", null, "Company"), company),
    h("label", null, h("span", null, "Seed"), seed),
    h("p", { class: "fine" }, "Same seed, same hidden numbers. Your current run is set aside, not deleted."),
    h("button", { class: "btn primary", type: "submit" }, "Start new run"),
    earlier.length > 0 && h("div", { class: "earlier" },
      h("div", { class: "stat-l" }, "Earlier runs"),
      ...earlier.map((e, i) => h("div", { class: "earlier-row" },
        h("span", null, `${e.G.company}, day ${e.G.day}, ${e.G.stats.sent} ${e.G.stats.sent === 1 ? "email" : "emails"}${e.G.status !== "playing" ? ` (${e.G.status})` : ""}`),
        h("button", { class: "link", type: "button", onclick: () => restoreRun(i) }, "Bring back"),
      )),
    ),
  );
}

// ---------------------------------------------------------------------------
// contact list

function waitingOnYou(id: string): boolean {
  const t = G.threads[id]!;
  const last = [...t].reverse().find((m) => m.from !== "system");
  const c = G.chars[id]!;
  if (!last || last.from !== "them" || c.blocked) return false;
  const live = c.type === "investor" ? !["passed", "committed"].includes(c.stage)
    : c.type === "customer" ? ["interested", "pilot", "cold"].includes(c.stage) : c.stage === "talking";
  return live && (c.pending !== null || (c.type === "customer" && c.issueOpen) || Object.values(G.cards).some((k) => k.from === id && k.status === "open"));
}

function drawList(): void {
  const list = $("list");
  const groups: [string, CharacterProfile["type"]][] = [["Investors", "investor"], ["Customers", "customer"], ["Candidates", "candidate"]];
  const kids: Node[] = [];
  for (const [title, type] of groups) {
    kids.push(h("h2", { class: "group" }, title));
    for (const id of ORDER) {
      const p = PROFILE_BY_ID[id]!;
      if (p.type !== type) continue;
      const c = G.chars[id]!;
      const t = G.threads[id]!;
      const last = [...t].reverse().find((m) => m.from !== "system");
      const unread = unreadCount(G, id);
      const st = stageLabel(c);
      const snippet = last ? `${last.from === "player" ? "You: " : ""}${last.body.replace(/\s+/g, " ").slice(0, 70)}` : p.about.slice(0, 70) + "…";
      kids.push(h("button", {
        class: `row ${ui.sel === id ? "sel" : ""} ${unread ? "unread" : ""}`, type: "button", "aria-current": ui.sel === id ? "true" : undefined,
        onclick: () => select(id),
      },
        h("span", { class: "row-top" },
          h("span", { class: "row-name" }, p.name),
          unread > 0 && h("span", { class: "badge", "aria-label": `${unread} unread` }, unread),
        ),
        h("span", { class: "row-org" }, `${p.role}, ${p.org}`),
        h("span", { class: "row-snip" }, snippet),
        h("span", { class: "row-foot" },
          h("span", { class: `pill ${st.tone}` }, st.text),
          waitingOnYou(id) && h("span", { class: "pill you" }, "Your move"),
        ),
      ));
    }
  }
  list.replaceChildren(...kids);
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
    h("div", { class: "coach-h" }, r.source === "claude" ? "How it read (Claude)" : "How it read (pattern reader)"),
    h("div", { class: "coach-r" },
      h("span", null, "Personal ", pips(r.personalization, 3, "Personal touch")),
      h("span", null, "Clear ", pips(r.clarity, 3, "Clarity")),
      h("span", null, `Tone: ${r.tone}`),
      h("span", null, `Read as ${ASK_LABEL[r.ask] ?? "a general note"}`),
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
  return h("article", { class: `msg ${mine ? "mine" : "theirs"}` },
    h("header", null,
      h("b", null, mine ? G.founder : p.name),
      h("span", null, `Day ${m.day}${m.pending ? " · being read…" : ""}${!mine && m.meta?.rewritten ? " · worded by Claude" : ""}`),
    ),
    h("div", { class: "body" }, m.body),
    m.attachment && attachmentChip(m.attachment),
    card && cardView(card),
    mine && !m.pending && coachBlock(m),
  );
}

function helpCard(): HTMLElement {
  if (ui.help === 1) {
    return h("section", { class: "help brief" },
      h("p", null, h("b", null, "Your goal: "), `sign a term sheet from a lead investor before day ${HORIZON}, and before the cash runs out. Three people have already written to you. Read who they are, answer them in your own words, then end the day to see what comes back. `,
        h("button", { class: "link", type: "button", onclick: () => { ui.help = 2; save(); drawThread(); $("msgs").scrollTop = 0; } }, "How to play"),
        " ",
        h("button", { class: "link", type: "button", onclick: () => { ui.help = 0; save(); drawThread(); } }, "Hide")),
    );
  }
  return h("section", { class: "help" },
    h("h3", null, "How to play"),
    h("ul", null,
      h("li", null, `You are ${G.founder}, founder of ${G.company}. It turns a photo of an invoice into finished books for independent restaurants. A dozen small cafés already pay for it.`),
      h("li", null, `The goal: sign a term sheet from a lead investor before day ${HORIZON}, and before the cash runs out.`),
      h("li", null, "You write real emails. Read each person's profile first; a note written for them lands better than one written for anyone."),
      h("li", null, "You can write three emails a day. Replies arrive on later days, so end the day when you are done."),
      h("li", null, "Prices, job offers and your numbers only count as attachments. Words alone never move money."),
      h("li", null, "Your numbers get checked. Investors compare what you say with a verified snapshot."),
      h("li", null, "Order matters: customers give you revenue, revenue gets investors, funding makes hires possible."),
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
  const head = $("head");
  head.replaceChildren(
    h("button", { class: "btn back", type: "button", onclick: () => { ui.view = "list"; drawAll(); } }, "Inbox"),
    h("div", { class: "head-main" },
      h("h1", null, p.name),
      h("div", { class: "head-sub" }, `${p.role}, ${p.org}`),
    ),
    h("div", { class: "head-side" },
      h("span", { class: `pill ${st.tone}` }, st.text),
      c.contacted && h("span", { class: "rapport" }, "Rapport ", pips(rapportPips(c), 5, "Rapport")),
    ),
  );
  const msgs = $("msgs");
  const stick = msgs.childElementCount > 0 && msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
  const kids: Node[] = [];
  if (ui.help) kids.push(helpCard());
  kids.push(h("section", { class: "about" }, h("div", { class: "stat-l" }, "Public profile"), h("p", null, p.about)));
  if (!t.length) kids.push(h("p", { class: "empty" }, `You have not written to ${p.first} yet.`));
  for (const m of t) kids.push(messageView(m, p));
  if (ui.coach && c.pending && waitingOnYou(id)) {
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
  const ta = h("textarea", {
    id: "draft", rows: 3, maxlength: MAX_EMAIL_CHARS, placeholder: `Write to ${p.first}…`, "aria-label": `Email to ${p.name}`,
    oninput: (e: Event) => { ui.drafts[id] = (e.target as HTMLTextAreaElement).value; grow(e.target as HTMLTextAreaElement); drawComposeState(); },
    onkeydown: (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); void send(); } },
  });
  ta.value = ui.drafts[id] ?? "";

  const attach = h("div", { class: "attach" });
  if (c.type === "customer") {
    attach.append(h("label", null, "Attach a quote: $",
      h("input", { type: "text", inputmode: "numeric", class: "num", value: ui.quote[id] ?? "", "aria-label": "Monthly price in dollars", oninput: (e: Event) => { ui.quote[id] = (e.target as HTMLInputElement).value; } }),
      " a month"));
  } else if (c.type === "candidate") {
    attach.append(h("label", null, "Attach an offer: $",
      h("input", { type: "text", inputmode: "numeric", class: "num wide", value: ui.salary[id] ?? "", "aria-label": "Yearly salary in dollars", oninput: (e: Event) => { ui.salary[id] = (e.target as HTMLInputElement).value; drawComposeState(); } }),
      " a year and ",
      h("input", { type: "text", inputmode: "decimal", class: "num", value: ui.equity[id] ?? "", "aria-label": "Equity percent", oninput: (e: Event) => { ui.equity[id] = (e.target as HTMLInputElement).value; } }),
      "% equity"),
      h("span", { class: "fine", id: "offerhint" }));
  } else {
    const m = metricsSnapshot(G) as Extract<Attachment, { kind: "metrics" }>;
    attach.append(h("label", { class: "check" },
      h("input", { type: "checkbox", checked: ui.metrics[id] ?? false, onchange: (e: Event) => { ui.metrics[id] = (e.target as HTMLInputElement).checked; } }),
      h("span", null, `Attach verified metrics (${money(m.mrr)} monthly revenue, ${m.customers} paying, team of ${m.team})`)));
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
  const hired = c.type === "candidate" && c.stage === "hired";
  box.classList.toggle("off", over || hired);
  let msg = G.focus === 1 ? "1 email left today" : `${G.focus} emails left today`;
  if (hired) msg = `${p.first} works with you now.`;
  else if (over) msg = "This run is over.";
  else if (G.focus <= 0) msg = "No emails left today. End the day to get more.";
  hint.textContent = msg;
  btn.disabled = over || hired || G.focus <= 0 || !(ui.drafts[id] ?? "").trim();
  const oh = document.getElementById("offerhint");
  if (oh && c.type === "candidate") {
    let salary = parseFloat((ui.salary[id] ?? "").replace(/[^0-9.]/g, ""));
    if (salary && (salary < 1000 || /k/i.test(ui.salary[id] ?? ""))) salary *= 1000;
    oh.textContent = salary ? `Runway with ${p.first} on payroll: ${sel.runwayMonths(G, (salary / 12) * sel.HIRE_OVERHEAD).toFixed(1)} months` : "";
  }
}

async function send(): Promise<void> {
  const id = ui.sel;
  const body = (ui.drafts[id] ?? "").trim();
  if (!body || G.status !== "playing") return;
  const { att, error } = attachmentFor(id);
  if (error) return flash(error);
  const ctx = readContext(G, id);
  const res = sendEmail(G, id, body, att);
  if (!res.ok) return flash(res.error);
  ui.drafts[id] = "";
  ui.quote[id] = "";
  ui.salary[id] = "";
  ui.equity[id] = "";
  ui.metrics[id] = false;
  ui.status = "";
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
    const text = await llmWrite(sample!, charId, draft, firstName(), G.company, playerEmail);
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
  if (got.length && !got.includes(ui.sel) && window.matchMedia("(min-width: 900px)").matches && !(ui.drafts[ui.sel] ?? "").trim()) ui.sel = got[0]!;
  composeFor = "";
  ui.confirm = null;
  busy = false;
  save();
  drawAll();
  toLatest();
  // Replies the rules have already scheduled by themselves (a decision after a meeting, a partner vote)
  // can be worded by Claude while the days pass. Only a few at a time, and only after the player acted.
  if (usingClaude()) {
    let n = 0;
    for (const ev of G.events) {
      if (ev.type !== "reply" || ev.text || rewriteTried.has(ev.id) || n >= 3) continue;
      n++;
      const lastMine = [...G.threads[ev.charId]!].reverse().find((m) => m.from === "player");
      void track(reword(ev.id, ev.charId, lastMine?.body ?? "", gen));
    }
  }
}

// ---------------------------------------------------------------------------
// endings

function drawEnd(): void {
  const end = $("end");
  const e = G.ending;
  if (!e) { end.hidden = true; end.replaceChildren(); return; }
  end.hidden = false;
  const facts = h("dl", { class: "facts" });
  const row = (k: string, v: string, wide = false) => facts.append(h("div", { class: wide ? "wide" : "" }, h("dt", null, k), h("dd", null, v)));
  row("Day", String(Math.min(e.day, HORIZON)));
  row("Emails sent", String(G.stats.sent));
  row("Monthly revenue", money(e.mrr));
  row("Customers", String(e.customers));
  row("Team", e.team.length ? `You, ${e.team.join(", ")}` : "Just you", true);
  const sheet = h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "endtitle" }, h("div", { class: "stripe", "aria-hidden": "true" }));
  if (e.kind === "won" && e.capTable) {
    const lead = PROFILE_BY_ID[e.leadId!]!;
    const ct = e.capTable;
    const seg = (cls: string, v: number, label: string) => v > 0.0005 ? h("i", { class: cls, style: `flex:${v}`, title: `${label} ${(v * 100).toFixed(1)}%` }) : null;
    sheet.append(
      h("div", { class: "end-k" }, `Day ${e.day} · seed round closed`),
      h("h2", { id: "endtitle" }, `${lead.org} leads. ${moneyShort(e.amount!)} at ${moneyShort(e.postMoney!)} post-money.`),
      h("p", { class: "end-big" }, "Your stake is worth ", h("b", null, moneyShort(e.stakeValue!)), " on paper."),
      h("div", { class: "cap", role: "img", "aria-label": "Ownership after the round" }, seg("f", ct.founder, "You"), seg("t", ct.team, "Team"), seg("a", ct.angel, "Angel"), seg("l", ct.lead, lead.first)),
      h("ul", { class: "cap-key" },
        h("li", null, h("i", { class: "f" }), `You ${(ct.founder * 100).toFixed(1)}%`),
        ct.team > 0.0005 && h("li", null, h("i", { class: "t" }), `Team ${(ct.team * 100).toFixed(1)}%`),
        ct.angel > 0.0005 && h("li", null, h("i", { class: "a" }), `Angel ${(ct.angel * 100).toFixed(2)}%`),
        h("li", null, h("i", { class: "l" }), `${lead.first} ${(ct.lead * 100).toFixed(1)}%`),
      ),
      facts,
      h("p", { class: "fine" }, "A faster close, a higher valuation and less equity given away all raise the number. Another seed has different people behind the same names."),
    );
  } else {
    const why: Record<string, [string, string]> = {
      cash: ["The bank account hit zero.", "Payroll and rent outran revenue before an investor committed. Hiring is the fastest way to spend the runway; customers and an angel check are the fastest ways to extend it."],
      time: [`Day ${HORIZON} arrived without a lead investor.`, "The round never came together. Investors move on numbers: signed customers first, then a verified snapshot when you are past the bar they named."],
      investors: ["Every investor who could lead has passed.", "With nobody left to lead, the round cannot close. Passes are usually final after a broken promise, an inflated number or one counter too many."],
      quit: ["You shut the company down.", "Sometimes that is the right call."],
    };
    const [title, body] = why[e.reason] ?? why.time!;
    sheet.append(
      h("div", { class: "end-k" }, `Day ${Math.min(e.day, HORIZON)} · the run is over`),
      h("h2", { id: "endtitle" }, title),
      h("p", null, body),
      facts,
    );
  }
  sheet.append(h("div", { class: "end-actions" },
    h("button", { class: "btn primary", type: "button", onclick: () => startRun(Math.floor(Math.random() * 90000) + 10000, G.founder, G.company) }, "Play again with a new seed"),
    h("button", { class: "btn", type: "button", onclick: () => startRun(G.seed, G.founder, G.company) }, "Replay this seed"),
    h("button", { class: "btn quiet", type: "button", onclick: () => { end.hidden = true; } }, "Look at the inbox"),
  ));
  end.replaceChildren(sheet);
}

// ---------------------------------------------------------------------------
// drawing and boot

function drawSoft(): void {
  drawRail();
  drawList();
  drawThread();
}

function drawAll(): void {
  $("app").dataset.view = ui.view;
  if (ui.view === "thread" || window.matchMedia("(min-width: 900px)").matches) markRead(G, ui.sel);
  drawRail();
  drawList();
  drawThread();
  drawEnd();
}

function startRun(seed: number, founder?: string, company?: string): void {
  setAside(G);
  runGen++;
  rewriteTried.clear();
  G = newGame(seed, founder, company);
  ui = { ...ui, sel: "rosa", view: "list", drafts: {}, quote: {}, salary: {}, equity: {}, metrics: {}, confirm: null, counter: null, status: "Day 1: three emails are waiting.", setup: false, company: false };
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
  try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(list)); } catch { /* storage is a convenience */ }
  setAside(G); // the run being left goes on the list in its place
  runGen++;
  rewriteTried.clear();
  G = pick.G;
  ui = { ...ui, sel: PROFILE_BY_ID[ui.sel] ? ui.sel : "rosa", view: "list", drafts: {}, quote: {}, salary: {}, equity: {}, metrics: {}, confirm: null, counter: null, status: G.status === "playing" ? `Day ${G.day}. This run is back.` : "", setup: false, company: false };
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
}

export function start(data: { G?: GameState; ui?: Partial<Ui> }): void {
  const saved = data && data.G ? { G: data.G, ui: data.ui ?? {} } : load();
  ui = {
    sel: "rosa", view: "list", coach: true, mode: "claude", drafts: {}, quote: {}, salary: {}, equity: {}, metrics: {},
    confirm: null, counter: null, counterValue: "", status: "Day 1: three emails are waiting.", setup: false, help: 1, company: false,
  };
  if (saved) {
    G = saved.G;
    Object.assign(ui, saved.ui);
    if (![0, 1, 2].includes(ui.help as number)) ui.help = 0;
    ui.status = G.status === "playing" ? `Day ${G.day}. Welcome back.` : "";
    if (!PROFILE_BY_ID[ui.sel]) ui.sel = "rosa";
  } else {
    G = newGame(Math.floor(Math.random() * 90000) + 10000);
  }
  drawAll();
  toLatest();
  void connect();
  const hot = (window as unknown as { claude?: { hot?: { snapshot?: (f: () => unknown) => void } } }).claude?.hot;
  hot?.snapshot?.(() => ({ G, ui }));
  // quitting is deliberately tucked away: it is in the debug hook, not on a button next to Send
  (window as unknown as Record<string, unknown>).__warmIntro = { state: () => G, quit: () => { quitRun(G); save(); drawAll(); } };
}
