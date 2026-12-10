// Balance report: play many seeded runs with each bot and print the outcomes.
import { BOTS, runBot, type RunResult } from "./bots.ts";

const N = Number(process.argv[2] ?? 300);
const only = process.argv[3]?.split(",");

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  return a[Math.floor(a.length / 2)]!;
}

console.log("bot        win%   medDay  p10-p90   lead d/t   medPost  medStake  hires signed  lost:cash/time  lies inj  sent");
for (const name of Object.keys(BOTS)) {
  if (only && !only.includes(name)) continue;
  const rs: RunResult[] = [];
  for (let i = 0; i < N; i++) rs.push(runBot(name, 1000 + i * 7919).result);
  const wins = rs.filter((r) => r.won);
  const days = wins.map((r) => r.day).sort((a, b) => a - b);
  const p = (q: number) => days[Math.min(days.length - 1, Math.floor(q * days.length))] ?? 0;
  const avg = (f: (r: RunResult) => number) => (rs.reduce((a, r) => a + f(r), 0) / rs.length).toFixed(2);
  console.log(
    [
      name.padEnd(9),
      ((100 * wins.length) / N).toFixed(1).padStart(5),
      String(median(days)).padStart(7),
      `${p(0.1)}-${p(0.9)}`.padStart(9),
      `${wins.filter((r) => r.lead === "daniel").length}/${wins.filter((r) => r.lead === "tessa").length}`.padStart(9),
      (median(wins.map((r) => r.post)) / 1e6).toFixed(1).padStart(8) + "M",
      (median(wins.map((r) => r.stake)) / 1e6).toFixed(1).padStart(8) + "M",
      avg((r) => r.hires).padStart(6),
      avg((r) => r.signed).padStart(6),
      `${rs.filter((r) => r.reason === "cash").length}/${rs.filter((r) => r.reason === "time" || r.reason === "timeout").length}`.padStart(13),
      avg((r) => r.liesCaught).padStart(6),
      avg((r) => r.injections).padStart(5),
      avg((r) => r.sent).padStart(6),
    ].join(" "),
  );
}
