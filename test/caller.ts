// What calls are worth: the careful bot, with and without picking up the phone.
// The caller does what a person could: asks a customer what they could spend, quotes inside the range
// it is told, answers a worry only when the product really covers it, and joins investor meetings live.
// Usage: node --import tsx test/caller.ts [runs] [start]
import { ORDER } from "../src/characters.ts";
import { callLine, canCall, endCall, endDay, newGame, quitJob, startCall } from "../src/engine.ts";
import { sanitizeMarket } from "../src/market.ts";
import * as sel from "../src/selectors.ts";
import type { CustomerState, EmailReading, GameState, StartId, Topic } from "../src/types.ts";
import { CONCERN_FEATURE } from "../src/world.ts";
import { BOTS, makeBot } from "./bots.ts";
import { STANDIN_ANSWER } from "./standin.ts";

const runs = Number(process.argv[2] ?? 60);
const start = (process.argv[3] ?? "side") as StartId;
const answer = (topic: Topic): EmailReading => ({ ask: "answer", topics: [topic], claims: [], personalization: 0, clarity: 2, tone: "neutral", addressedToSystem: false, systemQuote: "", evidence: [], source: "scripted" });
const theirLast = (s: GameState, id: string) => [...s.threads[id]!].reverse().find((m) => m.from === "them" && m.live);

function phone(s: GameState, quoted: Set<string>, stats: { calls: number; pilots: number; meetings: number }): void {
  for (const id of ORDER) {
    const c = s.chars[id]!;
    const check = canCall(s, id);
    if (!check.ok) continue;
    if (c.type === "investor" && check.meeting) {
      startCall(s, id);
      stats.meetings++;
      for (let i = 0; i < 4 && s.call?.meeting; i++) callLine(s, id, "Here is my answer to that, with the numbers behind it.", undefined, answer(s.call.agenda[s.call.asked]!));
      if (s.call) endCall(s);
      continue;
    }
    if (c.type !== "customer" || c.stage !== "interested" || quoted.has(id) || s.focus <= 1) continue;
    const cus = c as CustomerState;
    startCall(s, id);
    stats.calls++;
    callLine(s, id, "Before I pitch anything: what could you afford to spend on this each month?");
    const m = /between \$([\d,]+) and \$([\d,]+)/.exec(theirLast(s, id)?.body ?? "");
    if (m && s.call) {
      const lo = Number(m[1]!.replace(/,/g, "")), hi = Number(m[2]!.replace(/,/g, ""));
      quoted.add(id);
      callLine(s, id, "Here is a quote that fits what you told me.", { kind: "quote", monthly: Math.round((lo + (hi - lo) * 0.45) / 10) * 10 });
      // they may now ask about what worries them: answer only if the product really does it
      const asked = theirLast(s, id)?.meta;
      const topic = asked?.intent === "cus_question" ? (asked.facts.topic as Topic) : null;
      const owed = topic ? CONCERN_FEATURE[topic] : undefined;
      if (s.call && topic && topic !== "price" && (!owed || s.features[owed].shipped)) callLine(s, id, "It does that today, and I can show you.", undefined, answer(topic));
      if (cus.stage === "pilot") stats.pilots++;
    }
    if (s.call) endCall(s);
  }
}

function play(seed: number, withCalls: boolean) {
  const s = newGame(seed, undefined, undefined, { market: sanitizeMarket(STANDIN_ANSWER, "fills cancelled dental appointments"), start });
  const bot = makeBot(BOTS.careful!);
  const quoted = new Set<string>();
  const stats = { calls: 0, pilots: 0, meetings: 0 };
  while (s.status === "playing" && s.day < 240 && !s.round) {
    if (s.job && (sel.mrr(s) >= 800 || Object.values(s.cards).some((c) => c.status === "accepted"))) quitJob(s);
    if (withCalls) phone(s, quoted, stats);
    bot.day(s);
    if (s.status !== "playing" || s.round) break;
    endDay(s);
  }
  return { day: s.day, won: !!s.round, broke: s.status !== "playing" && !s.round, mrr: Math.round(sel.mrr(s)), q: Math.round(s.productQ * 100), lost: sel.customers(s).filter((c) => c.stage === "lost").length, ...stats };
}

const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
for (const withCalls of [false, true]) {
  const rs = Array.from({ length: runs }, (_, i) => play(1000 + i * 7919, withCalls));
  const won = rs.filter((r) => r.won);
  console.log(`${withCalls ? "with calls   " : "email only   "} round ${((won.length / runs) * 100).toFixed(0)}% · median day ${med(won.map((r) => r.day))} · p10-p90 ${[...won.map((r) => r.day)].sort((a, b) => a - b)[Math.floor(won.length * 0.1)]}-${[...won.map((r) => r.day)].sort((a, b) => a - b)[Math.floor(won.length * 0.9)]} · broke ${rs.filter((r) => r.broke).length} · product ${med(rs.map((r) => r.q))} · customers lost ${(rs.reduce((a, r) => a + r.lost, 0) / runs).toFixed(1)} · calls ${(rs.reduce((a, r) => a + r.calls, 0) / runs).toFixed(1)} (pilot on the call ${(rs.reduce((a, r) => a + r.pilots, 0) / runs).toFixed(1)}) · meetings joined ${(rs.reduce((a, r) => a + r.meetings, 0) / runs).toFixed(1)}`);
}
