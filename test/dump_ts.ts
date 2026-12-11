// Writes saves at interesting moments, for the headless page check:
//   node --import tsx test/dump_ts.ts <out-dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { endDay, newGame } from "../src/engine.ts";
import { sanitizeMarket } from "../src/market.ts";
import type { GameState } from "../src/types.ts";
import { makeBot, BOTS } from "./bots.ts";
import { STANDIN_ANSWER } from "./standin.ts";

const dir = process.argv[2] ?? "/tmp/wi-states";
mkdirSync(dir, { recursive: true });
const put = (name: string, s: GameState) => writeFileSync(`${dir}/${name}.json`, JSON.stringify({ G: s, ui: {} }));

// 1. a custom world on the day a term sheet is open and unsigned
{
  const s = newGame(1000, "Ada Lin", "Chairfill", { market: sanitizeMarket(STANDIN_ANSWER, "fills cancelled dental appointments") });
  const bot = makeBot({ ...BOTS.careful!, counter: false });
  const open = () => Object.values(s.cards).find((c) => c.kind === "termsheet" && c.status === "open");
  let prev = JSON.stringify(s);
  while (s.status === "playing" && s.day < 200 && !s.round) {
    prev = JSON.stringify(s);
    bot.day(s);
    if (s.round) break;
    endDay(s);
    if (open()) { prev = JSON.stringify(s); break; }
  }
  const at: GameState = JSON.parse(prev);
  const card = Object.values(at.cards).find((c) => c.kind === "termsheet" && c.status === "open");
  if (!card) throw new Error("no open term sheet reached");
  writeFileSync(`${dir}/termsheet.json`, JSON.stringify({ G: at, ui: { sel: card.from } }));
  console.log("termsheet: day", at.day, "from", card.from, "cash", Math.round(at.cash));
}
// 2. a company about to run out of money
{
  const s = newGame(7, "Ada Lin", "Chairfill", { market: sanitizeMarket(STANDIN_ANSWER, "fills cancelled dental appointments"), start: "savings" });
  s.cash = 150;
  put("broke", s);
  console.log("broke: cash", s.cash);
}
// 3. a custom world on the morning of an investor meeting, not yet held
{
  const s = newGame(16838, "Ada Lin", "Chairfill", { market: sanitizeMarket(STANDIN_ANSWER, "fills cancelled dental appointments") });
  const bot = makeBot(BOTS.careful!);
  let id = "";
  for (let d = 0; d < 70 && !id; d++) {
    id = Object.values(s.chars).find((c) => c.type === "investor" && c.stage === "meeting_set" && c.meetingDay === s.day)?.id ?? "";
    if (id) break;
    bot.day(s);
    endDay(s);
  }
  if (!id) throw new Error("no meeting morning reached");
  writeFileSync(`${dir}/meeting.json`, JSON.stringify({ G: s, ui: { sel: id } }));
  console.log("meeting: day", s.day, "with", id, "focus", s.focus);
}
