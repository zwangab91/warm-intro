// What a long run looks like now that nothing ends it: one bot, two years, a line every quarter.
import { sanitizeMarket } from "../src/market.ts";
import * as sel from "../src/selectors.ts";
import type { StartId } from "../src/types.ts";
import { runBot } from "./bots.ts";
import { STANDIN_ANSWER } from "./standin.ts";

const market = sanitizeMarket(STANDIN_ANSWER, "dental clinics");
const bot = process.argv[2] ?? "careful";
const start = (process.argv[3] ?? "side") as StartId;
for (const seed of [1000, 8919, 16838]) {
  const t0 = Date.now();
  for (const days of [90, 180, 365, 730]) {
    const { state: s } = runBot(bot, seed, days, { market, start, keepGoing: true });
    const signed = sel.customers(s).filter((c) => c.stage === "signed").length;
    const lost = sel.customers(s).filter((c) => c.stage === "lost").length;
    console.log(`seed ${seed} day ${String(s.day).padStart(3)} ${s.status.padEnd(7)} cash ${String(Math.round(s.cash / 1000)).padStart(6)}K  mrr ${String(Math.round(sel.mrr(s))).padStart(6)}  burn ${String(Math.round(sel.burn(s))).padStart(6)}  signed ${String(signed).padStart(3)} lost ${String(lost).padStart(3)}  team ${sel.teamSize(s)}  q ${s.productQ.toFixed(2)}  people ${Object.keys(s.chars).length}  sent ${s.stats.sent}  milestones ${s.milestones.length}`);
  }
  console.log(`  (${Date.now() - t0} ms)  ${runBot(bot, seed, 730, { market, start, keepGoing: true }).state.milestones.map((m) => `d${m.day} ${m.key}`).join(", ")}`);
}
