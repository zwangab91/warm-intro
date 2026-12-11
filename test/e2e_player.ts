// A bot player behind a pipe, for test/e2e_play.py, which plays the built page with it.
//
//   node --import tsx test/e2e_player.ts <bot> <seed>
//
// First it prints what the same bot does on that seed with no page at all. Then it answers one
// JSON line with one JSON line:
//   {"state": GameState}                    -> {"actions": [...], "after": GameState}
//       what the bot does today, and the state the rules reach once it has
//   {"read": {"state", "charId", "body"}}   -> {"reading": EmailReading}
//       the pattern reader's labels for one email, for a stand-in that plays Claude
//
// The bot keeps its memory between lines, as a person keeps theirs between days.

import { createInterface } from "node:readline";
import { PROFILE_BY_ID } from "../src/characters.ts";
import { readContext } from "../src/engine.ts";
import { scriptedRead } from "../src/reader.ts";
import type { GameState } from "../src/types.ts";
import { BOTS, makeBot, runBot, type BotAction } from "./bots.ts";

const name = process.argv[2] ?? "careful";
const seed = Number(process.argv[3] ?? 1000);
if (!BOTS[name]) {
  console.error(`unknown bot "${name}": one of ${Object.keys(BOTS).join(", ")}`);
  process.exit(2);
}

let today: BotAction[] = [];
const bot = makeBot(BOTS[name]!, (a) => today.push(a));
const say = (o: unknown) => process.stdout.write(JSON.stringify(o) + "\n");

say({ expected: runBot(name, seed).result });

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const msg = JSON.parse(line) as { state?: GameState; read?: { state: GameState; charId: string; body: string } };
  if (msg.read) {
    say({ reading: scriptedRead(msg.read.body, readContext(msg.read.state, msg.read.charId)) });
  } else if (msg.state) {
    today = [];
    bot.day(msg.state);
    const person = (a: BotAction) => PROFILE_BY_ID[a.do === "send" ? a.to : a.from]!.name;
    say({ actions: today.map((a) => ({ ...a, name: person(a) })), after: msg.state });
  }
}
