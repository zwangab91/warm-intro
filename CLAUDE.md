# Warm Intro

A single-player startup founder game played through an email inbox: ten people, three emails a day,
one goal (a term sheet from a lead investor before day 90). TypeScript, no runtime dependencies, no
server. It builds to one self-contained page, `dist/index.html`, which is published as a private
Claude artifact.

**Read `HANDOFF.md` before changing direction.** It holds the owner's goals in their own words, the
history of four versions and why this one is the base, what the other branches contain, and the open
questions.

`reports/Warm Intro game plan.md` is a proposed plan for where the game goes next (11 December 2026):
six stages, each with a page to play and a gate to pass, starting with an outside playtest. The owner
has not approved it yet, so check with them before building from it. The research behind it is in
`research_notes/Warm Intro game plan/`; `local_measurements.md` there holds bot measurements of the
current build.

## Commands

Node 22.

```bash
npm install
npm run typecheck
npm test                       # 18 tests: rules, red team, model layer
npm run build                  # writes dist/index.html
npm run pagecheck              # python3 test/page_check.py: plays the built page in headless Chrome
npm run e2e                    # python3 test/e2e_play.py: bots play three whole runs through the built page
npm run sim                    # bot balance report
node --import tsx test/trace.ts careful 1000 full   # one bot's whole run, as text
```

`npm run pagecheck` and `npm run e2e` need Python Playwright (`pip install playwright`) and a Chrome
or Chromium binary (`CHROME=/path/to/chrome`, or `playwright install chromium`).

After any change to `src/` or `index.template.html`: typecheck, test, build, page check, e2e, and
commit `dist/index.html` together with the source. It is tracked on purpose, because it is what gets
published.

## Where things are

| File | Job |
| --- | --- |
| `src/rules.ts` | Every decision: `decide`, thresholds in `CFG`. No model calls |
| `src/engine.ts` | State changes: `newGame`, `sendEmail`, `processEmail`, `endDay`, cards |
| `src/reader.ts` | Pattern reader, injection patterns, claim extraction, `sanitizeReading` |
| `src/llm.ts` | The two prompts (read an email, word a reply) and the checks on what comes back |
| `src/writer.ts` | Scripted text of every reply, per person and decision |
| `src/characters.ts` | The ten people |
| `src/selectors.ts` | Derived numbers (revenue, burn, runway, cap table, what claims are checked against) |
| `src/types.ts` | All state as plain JSON, and the closed `EmailReading` type |
| `src/app.ts` | The page: inbox, thread, compose, company panel, New run and earlier runs |
| `index.template.html` | Markup and CSS; `build.mjs` inlines the bundle |
| `test/` | `core.test.ts`, `llm.test.ts`, bots and `sim.ts`, `page_check.py`, `e2e_play.py` and its bot process `e2e_player.ts` |

## Rules that must keep holding

1. The rules decide every outcome. A model only reads (email to `EmailReading`) and writes (a
   decision already made, in the person's voice). It never sees hidden state and never decides.
2. Wording moves a score by at most `CFG.TEXT_CAP` (0.10) either way. A lead investor's verdict uses
   numbers only.
3. Prices, offers and the player's numbers count only as attachments and cards. Prose never moves
   money, and a model's rewrite may not add a figure or a commitment (`checkRewrite`).
4. Player text is data. Prompts wrap it in a tag with a one-off name; text aimed at the game is
   flagged and costs trust.
5. Every model output is validated, and every model call has a scripted fallback. The game must play
   the same with Claude unavailable.
6. Text from players and from models enters the page through `textContent` only.
7. A run replays exactly from its seed.
8. A stored run is never broken or thrown away: migrate it or use a new storage key, and New run sets
   the current run aside (`setAside`).

Rules 1 to 5 and 7 have tests in `test/core.test.ts` and `test/llm.test.ts`; rule 8 is covered by
`test/page_check.py`. `test/e2e_play.py` checks rules 5 and 7 in the page itself: a whole run played
through it, with and without a stand-in for Claude, matches the rules run without a page after every
day. Add a test with any new rule.

## Working agreements

- `main` is the inbox version. The owner chose it on 2026-12-11 over three later, larger versions
  because its start is simple. Keep the first screen an inbox that needs no explanation, and propose
  before adding a system.
- `founder-mode`, `sandbox` and `calls` are archives to port from, not to merge. `HANDOFF.md`
  section 5 lists what each holds.
- One writer at a time: this repository is owned by the Claude Code session working on it.
- The owner judges by a page they can play. Show the result, and say what was and was not checked.
- Git identity: in a fresh clone, Claude sets `git config user.name "Claude"` and
  `git config user.email "noreply@anthropic.com"` and authors its commits as Claude, with the
  exact-model `Co-Authored-By` trailer appended. That keeps the `claude` avatar in GitHub's
  contributor list, as in the owner's other repositories. The owner's own commits stay authored as
  them.

## Publishing the page

The live artifact is "Warm Intro", slug `5024c611-081c-45e2-b62f-7a3c0ee5625e`, private to the owner,
with the capability `{ "sample": {} }`. It is republished in place by uploading `dist/index.html` as
`index.html` with the artifact tools (`publish_files`, with the slug and the live `base_version`).
Opened from disk, the same file runs on the pattern reader and scripted replies. This repository is
public; the artifact is not, and sharing it is the owner's decision.
