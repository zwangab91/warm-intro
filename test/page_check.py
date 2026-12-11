#!/usr/bin/env python3
"""Opens dist/index.html in headless Chrome and plays through the basics.

Run `npm run build` first. Needs Python Playwright (`pip install playwright`) and a Chrome or
Chromium binary: set CHROME=/path/to/chrome, or run `playwright install chromium` to use its own.

What it checks, without Claude and with a stand-in for Claude:
  - the page opens straight into the inbox, with ten people and no errors
  - an email can be sent, the day ended, and a reload resumes the run
  - New run sets the current run aside, and Bring back restores it
  - with Claude available, an email is read and the reply worded through it
  - nothing overflows sideways at the width of a side panel or a phone

Exit code 0 when everything holds, 1 otherwise.
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "dist" / "index.html").as_uri()
EMAIL = ("Thanks for writing. It reads your supplier invoices and keeps the books current, and for "
         "three taquerias it is $240 a month. Could I show you on Thursday?")

# A stand-in for the artifact runtime's claude.use("sample"). The reader gets a valid set of labels;
# the writer gets the scripted draft back unchanged, which passes checkRewrite.
CLAUDE_STANDIN = r"""
(() => {
  window.__calls = [];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const sample = async (input, opts) => {
    window.__calls.push("write:" + (opts && opts.modelTier));
    await wait(40);
    const m = /DRAFT:\n([\s\S]*?)\n\n<context-/.exec(input);
    return { text: m ? m[1] : "ok", truncated: false };
  };
  sample.json = async (input, opts) => {
    window.__calls.push("read:" + (opts && opts.modelTier));
    await wait(40);
    const pending = /waiting for an answer about: ([a-z]+)/.exec(input);
    return {
      ask: "answer", topics: pending && pending[1] !== "nothing" ? [pending[1]] : [], claims: [],
      personalization: 1, clarity: 2, tone: "neutral", addressedToSystem: false, systemQuote: "", evidence: [],
    };
  };
  window.claude = { use: async (name) => (name === "sample" ? sample : null) };
})();
"""

failures: list[str] = []
errors: list[str] = []


def check(name: str, ok: bool, detail: object = "") -> None:
    print(("ok   " if ok else "FAIL ") + name + (f"  [{detail}]" if detail != "" and not ok else ""))
    if not ok:
        failures.append(name)


def chrome() -> str | None:
    wanted = os.environ.get("CHROME")
    if wanted:
        return wanted
    for path in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(path):
            return path
    return None  # Playwright's own Chromium, if installed


def state(page, expr: str):
    return page.evaluate("() => { const s = window.__warmIntro.state(); return " + expr + "; }")


def send(page, who: str = "Rosa") -> None:
    page.locator(f".row:has-text('{who}')").first.click()
    page.wait_for_selector("#draft")
    page.fill("#draft", EMAIL)
    page.click("#sendbtn")
    page.wait_for_timeout(300)


def open_new_run(page) -> None:
    if page.locator(".setup").count():
        return
    toggle = page.locator(".companytoggle")  # narrow screens fold the company panel away
    if toggle.count() and toggle.is_visible() and toggle.get_attribute("aria-expanded") != "true":
        toggle.click()
    page.click("button.link:has-text('New run')")
    page.wait_for_selector(".setup")


def main() -> int:
    if not (ROOT / "dist" / "index.html").exists():
        print("dist/index.html is missing: run `npm run build` first")
        return 1
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome(), args=["--no-sandbox", "--disable-background-networking"])

        def context(width: int = 1360, height: int = 900, standin: bool = False, scale: int = 1):
            ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=scale)
            if standin:
                ctx.add_init_script(CLAUDE_STANDIN)
            page = ctx.new_page()
            page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(f"page: {e}"))
            return page

        # 1. No Claude: straight into the inbox, play a day, reload
        page = context()
        page.goto(URL)
        page.wait_for_selector(".row")
        check("opens into a run on day 1", state(page, "s.day === 1 && s.status === 'playing'"))
        check("ten people in the inbox", page.locator(".row").count() == 10, page.locator(".row").count())
        check("three emails are waiting", state(page, "Object.values(s.threads).filter(t => t.length).length") == 3)
        send(page)
        check("an email is sent", state(page, "s.stats.sent") == 1)
        page.click("text=End day")
        page.wait_for_timeout(400)
        check("the day ends", state(page, "s.day") == 2)
        page.reload()
        page.wait_for_selector(".row")
        check("a reload resumes the run", state(page, "s.day === 2 && s.stats.sent === 1"), page.inner_text("#status"))

        # 2. New run sets the run aside; Bring back restores it
        open_new_run(page)
        page.click(".setup button[type=submit]")
        page.wait_for_timeout(250)
        check("New run starts a fresh run", state(page, "s.day === 1 && s.stats.sent === 0"))
        open_new_run(page)
        page.click(".setup button[type=submit]")  # a second one straight away must not push the real run out
        page.wait_for_timeout(250)
        open_new_run(page)
        rows = page.locator(".earlier-row").all_inner_texts()
        check("the replaced run is listed under Earlier runs", len(rows) == 1 and "day 2" in rows[0], rows)
        page.click(".earlier-row button")
        page.wait_for_timeout(250)
        check("Bring back restores it", state(page, "s.day === 2 && s.stats.sent === 1"))
        page.reload()
        page.wait_for_selector(".row")
        check("and it survives a reload", state(page, "s.day === 2 && s.stats.sent === 1"))
        page.close()

        # 3. With a stand-in for Claude: the email is read and the reply worded through it
        page = context(standin=True)
        page.goto(URL)
        page.wait_for_selector(".row")
        page.wait_for_timeout(300)
        send(page)
        page.wait_for_timeout(800)
        calls = page.evaluate("() => window.__calls")
        read_by = state(page, "(Object.values(s.threads).flat().filter(m => m.from === 'player').pop().reading || {}).source")
        check("Claude reads the email", read_by == "claude" and "read:quick" in calls, (read_by, calls))
        check("Claude words the reply", "write:quick" in calls, calls)
        page.close()

        # 4. Narrow layouts: the panel beside a chat, and a phone
        for name, width, height in (("side panel", 659, 1018), ("phone", 390, 780)):
            page = context(width, height, scale=2)
            page.goto(URL)
            page.wait_for_selector(".row")
            page.locator(".row:has-text('Rosa')").first.click()
            page.wait_for_selector("#draft")
            wide = page.evaluate("() => document.documentElement.scrollWidth > document.documentElement.clientWidth")
            check(f"no sideways overflow on a {name}", not wide)
            page.close()

        browser.close()

    check("no console or page errors", not errors, errors[:3])
    print(f"\n{'all checks passed' if not failures else str(len(failures)) + ' check(s) failed'}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
