// Writes a saved game that is paused on an open term sheet, for the browser check.
import { writeFileSync } from "node:fs";
import { endDay, newGame } from "../src/engine.ts";
import { BOTS, makeBot } from "./bots.ts";
import { acceptCard } from "../src/engine.ts";
const s = newGame(1000);
const bot = makeBot({ ...BOTS.careful!, counter: false });
let found = "";
while (s.status === "playing" && s.day < 90) {
  // accept SAFEs but stop before signing a term sheet
  for (const c of Object.values(s.cards)) if (c.status === "open" && c.kind === "safe") acceptCard(s, c.id);
  const ts = Object.values(s.cards).find((c) => c.kind === "termsheet" && c.status === "open");
  if (ts) { found = ts.from; break; }
  bot.day(s);
  endDay(s);
}
writeFileSync("/tmp/ts_state.json", JSON.stringify({ G: s, ui: { sel: found, tab: "inbox", coach: true, mode: "claude", help: 0 } }));
console.log("day", s.day, "term sheet from", found, "status", s.status);
