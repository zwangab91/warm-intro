// Balance report: play many seeded runs with each bot and print the outcomes.
import { BOTS, runBot, type RunResult } from "./bots.ts";

const N = Number(process.argv[2] ?? 200);
const only = process.argv[3]?.split(",");
const median = (xs: number[]) => (xs.length ? [...xs].sort((x, y) => x - y)[Math.floor(xs.length / 2)]! : 0);

console.log("bot           win%  medDay   p10-p90  medPost medStake  hires signed lost  ship  q  intros people  cash/time/inv  lies  inj  sent");
for (const name of Object.keys(BOTS)) {
  if (only && !only.includes(name)) continue;
  const rs: RunResult[] = [];
  for (let i = 0; i < N; i++) rs.push(runBot(name, 1000 + i * 7919).result);
  const wins = rs.filter((r) => r.won);
  const days = wins.map((r) => r.day).sort((a, b) => a - b);
  const p = (q: number) => days[Math.min(days.length - 1, Math.floor(q * days.length))] ?? 0;
  const avg = (f: (r: RunResult) => number, d = 1) => (rs.reduce((a, r) => a + f(r), 0) / rs.length).toFixed(d);
  console.log([
    name.padEnd(12), ((100 * wins.length) / N).toFixed(1).padStart(5), String(median(days)).padStart(7), `${p(0.1)}-${p(0.9)}`.padStart(9),
    (median(wins.map((r) => r.post)) / 1e6).toFixed(1).padStart(7) + "M", (median(wins.map((r) => r.stake)) / 1e6).toFixed(1).padStart(7) + "M",
    avg((r) => r.hires).padStart(6), avg((r) => r.signed).padStart(6), avg((r) => r.lost).padStart(4), avg((r) => r.shipped).padStart(5),
    avg((r) => r.q, 0).padStart(3), avg((r) => r.intros).padStart(6), avg((r) => r.people, 0).padStart(6),
    `${rs.filter((r) => r.reason === "cash").length}/${rs.filter((r) => r.reason === "time").length}/${rs.filter((r) => r.reason === "investors").length}`.padStart(13),
    avg((r) => r.liesCaught).padStart(5), avg((r) => r.injections).padStart(4), avg((r) => r.sent, 0).padStart(5),
  ].join(" "));
}
