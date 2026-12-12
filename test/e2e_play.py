#!/usr/bin/env python3
"""Plays whole runs through dist/index.html in headless Chrome, from day 1 to the ending.

Run `npm run build` first. Needs what test/page_check.py needs (Python Playwright and a Chrome or
Chromium binary), and Node with the dev dependencies for the bot.

A bot from test/bots.ts decides what to do each day. This script does it the way a person would:
it opens the thread, types the email, fills in the quote or the offer or ticks the metrics box,
presses Send, signs and counters on the cards, and presses End day. It reads the state through the
page's debug hook and changes it only through what is on screen.

Three runs, each on the same seed:
  - a careful player, pattern reader and scripted replies. After every day the state in the page
    must equal the state the rules reach with no page at all, and the run must end as that bot's
    run ends in `npm run sim`.
  - the same player with a stand-in for Claude that reads every email and words every reply. The
    stand-in answers with the pattern reader's labels, so the same check holds: the run must be
    the same one, which is rule 5 (the game plays the same with Claude unavailable).
  - a sloppy player, who never closes the round, for the losing end of the game.

  python3 test/e2e_play.py                 # the three runs on seed 1000
  python3 test/e2e_play.py --seed 42
  python3 test/e2e_play.py --shots out/    # also save pictures of the careful run

Exit code 0 when everything holds, 1 otherwise.
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys

from playwright.sync_api import sync_playwright

from page_check import chrome

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "dist" / "index.html").as_uri()
STATE = "() => JSON.stringify(window.__warmIntro.state())"

# What may differ between the page and the rules run without it, and nothing else may: which
# messages have been opened, who did the reading, and the wording a model returned for a reply
# that is still on its way (once delivered, the body is compared like any other).
VIEW_ONLY = {"unread", "source", "rewritten"}

# A stand-in for the artifact runtime's claude.use("sample"). The reader answers with the pattern
# reader's labels for the email the page is waiting on (window.__e2eRead asks the bot process);
# the writer gives the scripted draft back unchanged, which passes checkRewrite.
CLAUDE_STANDIN = r"""
(() => {
  window.__calls = { read: 0, write: 0 };
  const sample = async (input) => {
    window.__calls.write++;
    const m = /DRAFT:\n([\s\S]*?)\n\n<context-/.exec(input);
    return { text: m ? m[1] : "ok", truncated: false };
  };
  sample.json = async () => {
    window.__calls.read++;
    const s = window.__warmIntro.state();
    for (const [charId, thread] of Object.entries(s.threads))
      for (const m of thread) if (m.pending) return JSON.parse(await window.__e2eRead(JSON.stringify(s), charId, m.body));
    return {};
  };
  window.claude = { use: async (name) => (name === "sample" ? sample : null) };
})();
"""

failures: list[str] = []


def check(name: str, ok: bool, detail: object = "") -> None:
    print(("ok   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail != "" and not ok else ""))
    if not ok:
        failures.append(name)


class Bot:
    """test/e2e_player.ts: one line in, one line out."""

    def __init__(self, name: str, seed: int) -> None:
        self.proc = subprocess.Popen(
            ["node", "--import", "tsx", "test/e2e_player.ts", name, str(seed)],
            cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, encoding="utf-8")
        self.expected = self._answer()["expected"]

    def _answer(self) -> dict:
        line = self.proc.stdout.readline()
        if not line:
            raise RuntimeError("the bot process stopped")
        return json.loads(line)

    def ask(self, msg: dict) -> dict:
        self.proc.stdin.write(json.dumps(msg) + "\n")
        self.proc.stdin.flush()
        return self._answer()

    def close(self) -> None:
        self.proc.stdin.close()
        self.proc.wait(timeout=10)


def strip(x):
    if isinstance(x, dict):
        waiting_reply = x.get("type") == "reply" and "spec" in x
        return {k: strip(v) for k, v in x.items() if k not in VIEW_ONLY and not (waiting_reply and k == "text")}
    if isinstance(x, list):
        return [strip(v) for v in x]
    return x


def first_difference(a, b, path: str = "state") -> str:
    if type(a) is not type(b):
        return f"{path}: {a!r} in the page, {b!r} by the rules"
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                return f"{path}.{k}: only {'in the page' if k in a else 'by the rules'}"
            if a[k] != b[k]:
                return first_difference(a[k], b[k], f"{path}.{k}")
    elif isinstance(a, list):
        if len(a) != len(b):
            return f"{path}: {len(a)} entries in the page, {len(b)} by the rules"
        for i, (x, y) in enumerate(zip(a, b)):
            if x != y:
                return first_difference(x, y, f"{path}[{i}]")
    return f"{path}: {a!r} in the page, {b!r} by the rules"


def game(page) -> dict:
    return json.loads(page.evaluate(STATE))


def open_thread(page, name: str) -> None:
    row = page.locator(".row", has=page.locator(".row-name", has_text=re.compile(f"^{re.escape(name)}$")))
    row.click()
    page.locator(".row.sel .row-name", has_text=name).wait_for()
    page.wait_for_selector("#draft")


def settled(page) -> None:
    """Every email sent so far has been read, by whoever is reading."""
    page.wait_for_function("() => !Object.values(window.__warmIntro.state().threads).some(t => t.some(m => m.pending))", timeout=15000)


def send(page, a: dict) -> None:
    sent = game(page)["stats"]["sent"]
    open_thread(page, a["name"])
    page.fill("#draft", a["body"])
    att = a.get("attachment")
    if att and att["kind"] == "quote":
        page.fill("[aria-label='Monthly price in dollars']", str(att["monthly"]))
    elif att and att["kind"] == "offer":
        page.fill("[aria-label='Yearly salary in dollars']", str(att["salary"]))
        page.fill("[aria-label='Equity percent']", str(att["equityPct"]))
    elif att:
        page.check(".attach input[type=checkbox]")
    page.click("#sendbtn")
    page.wait_for_function("n => window.__warmIntro.state().stats.sent === n", arg=sent + 1, timeout=5000)
    settled(page)


def sign(page, a: dict) -> None:
    open_thread(page, a["name"])
    card = page.locator(".ticket.open")
    card.get_by_role("button", name="Sign", exact=True).click()
    card.get_by_role("button", name=re.compile("^Confirm: sign")).click()


def counter(page, a: dict) -> None:
    open_thread(page, a["name"])
    card = page.locator(".ticket.open")
    card.get_by_role("button", name="Counter", exact=True).click()
    page.fill("[aria-label='Post-money valuation in millions of dollars']", repr(a["postMoney"] / 1e6))
    card.get_by_role("button", name="Send counter").click()


def end_day(page, day: int) -> None:
    page.get_by_role("button", name="End day").click()
    page.wait_for_function(
        "d => { const s = window.__warmIntro.state(); return s.day > d || s.status !== 'playing'; }", arg=day, timeout=20000)


def play(browser, label: str, bot_name: str, seed: int, claude: bool, shots: pathlib.Path | None) -> None:
    print(f"\n{label}")
    bot = Bot(bot_name, seed)
    errors: list[str] = []
    ctx = browser.new_context(viewport={"width": 1360, "height": 900}, device_scale_factor=2 if shots else 1)
    if claude:
        ctx.add_init_script(CLAUDE_STANDIN)
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"page: {e}"))
    if claude:
        page.expose_function("__e2eRead", lambda state, char_id, body: json.dumps(
            bot.ask({"read": {"state": json.loads(state), "charId": char_id, "body": body}})["reading"]))

    def shot(name: str) -> None:
        if shots:
            page.evaluate("() => { document.getElementById('rail').scrollTop = 0; }")  # New run sits at the foot of it
            page.screenshot(path=str(shots / f"{name}.png"))

    page.goto(URL)
    page.wait_for_selector(".row")
    if claude:
        page.wait_for_selector(".segs")  # the Claude / Scripted switch appears once Claude has answered

    # a new run on the seed, through the form a person would use
    page.click("button.link:has-text('New run')")
    page.wait_for_selector(".setup")
    page.fill(".setup [aria-label='Seed']", str(seed))
    page.click(".setup button[type=submit]")
    page.wait_for_function("n => window.__warmIntro.state().seed === n", arg=seed)
    check("a new run starts on the seed", game(page)["day"] == 1)
    shot("1-day-one")

    drift = ""
    did = {"send": 0, "sign": 0, "counter": 0}
    kinds: set[str] = set()
    seen_reply = seen_card = False
    while True:
        s = game(page)
        if s["status"] != "playing" or s["day"] > 240:
            break
        today = bot.ask({"state": s})
        for a in today["actions"]:
            if a["do"] == "send":
                send(page, a)
                kinds.add(a.get("attachment", {}).get("kind", "no attachment"))
            elif a["do"] == "sign":
                if not seen_card:
                    open_thread(page, a["name"])
                    shot("3-an-offer-to-sign")
                    seen_card = True
                sign(page, a)
            else:
                counter(page, a)
            did[a["do"]] += 1
        if claude:
            settled(page)
        now = game(page)
        if not drift and strip(now) != strip(today["after"]):
            drift = f"day {s['day']}: " + first_difference(strip(now), strip(today["after"]))
        if not seen_reply and s["day"] >= 12 and today["actions"]:
            shot("2-a-thread")
            seen_reply = True
        if now["status"] != "playing":
            break
        end_day(page, now["day"])

    final = game(page)
    page.wait_for_selector("#end:not([hidden])")
    shot("4-the-ending")
    ending = final["ending"] or {}
    want = bot.expected
    got = {
        "won": final["status"] == "won", "day": final["day"], "reason": ending.get("reason", "timeout"),
        "lead": ending.get("leadId") or "", "post": ending.get("postMoney") or 0, "stake": ending.get("stakeValue") or 0,
        "sent": final["stats"]["sent"],
    }
    check("the page and the rules agree after every day", not drift, drift)
    check(f"the run ends as this bot's run ends without the page ({'won' if want['won'] else 'lost: ' + want['reason']}, day {want['day']})",
          all(got[k] == want[k] for k in got), {k: (got[k], want[k]) for k in got if got[k] != want[k]})
    headline = page.locator("#end h2").inner_text()
    check("the ending is on screen", ("leads" in headline) == want["won"], headline)
    if claude:
        calls = page.evaluate("() => window.__calls")
        read_by = [m["reading"]["source"] for t in final["threads"].values() for m in t if m["from"] == "player"]
        check("every email was read through Claude", read_by.count("claude") == len(read_by) == calls["read"], (len(read_by), calls))
        check("replies were worded through Claude", calls["write"] > 0, calls)
    check("no console or page errors", not errors, errors[:3])
    print(f"     {did['send']} emails ({', '.join(sorted(kinds))}), {did['sign']} signed, {did['counter']} countered: {headline}")
    ctx.close()
    bot.close()


def main() -> int:
    ap = argparse.ArgumentParser(description="Play whole runs through the built page.")
    ap.add_argument("--seed", type=int, default=1000)
    ap.add_argument("--shots", type=pathlib.Path, help="a folder for pictures of the careful run")
    args = ap.parse_args()
    if not (ROOT / "dist" / "index.html").exists():
        print("dist/index.html is missing: run `npm run build` first")
        return 1
    if args.shots:
        args.shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome(), args=["--no-sandbox", "--disable-background-networking"])
        play(browser, f"A careful player, scripted, seed {args.seed}", "careful", args.seed, False, args.shots)
        play(browser, f"The same player, with a stand-in for Claude, seed {args.seed}", "careful", args.seed, True, None)
        play(browser, f"A sloppy player, scripted, seed {args.seed}", "sloppy", args.seed, False, None)
        browser.close()
    print(f"\n{'all checks passed' if not failures else str(len(failures)) + ' check(s) failed'}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
