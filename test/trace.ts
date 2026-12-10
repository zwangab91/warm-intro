import { PROFILE_BY_ID } from "../src/characters.ts";
import { runBot } from "./bots.ts";
const name = process.argv[2] ?? "careful";
const seed = Number(process.argv[3] ?? 1000);
const full = process.argv[4] === "full";
const { state: s, result } = runBot(name, seed);
console.log(JSON.stringify(result));
for (const j of s.journal) console.log(`d${j.day}: ${j.text}`);
if (full) {
  for (const id of Object.keys(s.threads)) {
    console.log(`\n=== ${PROFILE_BY_ID[id]!.name} [${(s.chars[id] as any).stage}] trust ${Math.round(s.chars[id]!.trust)}`);
    for (const m of s.threads[id]!) {
      const tag = m.from === "them" ? `<- ${m.meta?.intent}` : m.from === "player" ? `-> you${m.attachment ? " [" + m.attachment.kind + "]" : ""}` : "--";
      console.log(`d${m.day} ${tag}: ${m.body.replace(/\n+/g, " / ").slice(0, 230)}`);
      if (m.notes?.length) console.log(`      notes: ${m.notes.join(" | ")}  (rapport ${m.rapport})`);
    }
  }
}
