# Warm Intro

A single-player startup game played through an inbox. You write real emails to ten fictional
investors, customers and job candidates and try to close a seed round before day 90.

This is step 1.1 of the build plan: the inbox, ten characters, one goal.

**Continuing this project?** `HANDOFF.md` has the owner's goals, the history of the four versions
built so far (three of them on other branches), code pointers and open questions. `CLAUDE.md` is the
short version for Claude Code.

Starting a new run sets the current one aside instead of deleting it: up to three earlier runs are
kept (the longest ones, when there are more) and can be brought back from the New run form.

## Run it

```
npm install
npm test          # rules, red-team and model-layer tests
npm run sim       # balance report: bot players over many seeds
npm run build     # writes dist/index.html, one self-contained page
npm run pagecheck # plays the built page in headless Chrome (needs Python Playwright and Chrome)
npm run e2e       # bots play three whole runs through the built page, day 1 to the ending (same needs)
```

`dist/index.html` opens straight from disk. Published as a Claude artifact it can also ask
Claude to read emails and word replies (the `sample` capability); without that it runs on the
pattern reader and scripted replies, with the same rules.

## How it is put together

| File | Job |
| --- | --- |
| `src/types.ts` | Game state as plain JSON, and the closed `EmailReading` type |
| `src/characters.ts` | Ten public profiles; hidden numbers rolled per seed |
| `src/reader.ts` | Pattern reader, injection patterns, claim extraction, `sanitizeReading` for model output |
| `src/rules.ts` | Every decision. No model calls |
| `src/engine.ts` | State transitions: send, process, end day, cards, endings |
| `src/writer.ts` | Scripted replies per character and decision |
| `src/llm.ts` | Reader and writer prompts, and the checks on what comes back |
| `src/app.ts` | The inbox UI |
| `test/bots.ts`, `test/sim.ts` | Bot players and the balance report |

The model reads (email to labels) and writes (decision to prose). It never decides.

- Wording moves a score by at most 0.10 either way; fit, verified traction, team, trust and
  competition for the round drive the rest.
- A lead investor's verdict uses numbers only, so an invitation to diligence is never a trap.
- Money moves only through attachments and cards: quotes, offers, metrics snapshots, SAFEs, term sheets.
- Claims are compared with the books. An inflated number that is not caught at once is caught at
  the snapshot or before a wire.
- Text aimed at the game is flagged by patterns, and by the model only when it quotes the words.
  Flagged emails cost trust; a second one ends the conversation.
- A rewrite by the model is used only if it keeps the draft's figures and adds no new commitment.

## Balance (300 seeds per bot, pattern reader)

| Bot | Wins | Median close | Median founder stake |
| --- | --- | --- | --- |
| careful: personal, answers questions, waits for the bar investors name | 100% | day 51 | $16.4M |
| generic: same play, form-letter wording | 99.7% | day 49 | $13.4M |
| casual: one email a day | 99.7% | day 53 | $14.9M |
| solo: never hires | 99.3% | day 75 | $14.8M |
| sloppy, lazy, liar, fibber, injector, spammer | 0% | | |

Attentive play closes the round in almost every seed; the score separates good from great.
Tightening that is a tuning job for after the first playtests.

## Next in the plan

1.2 talent network and deal room, 1.3 rival companies and a news feed, then friend leagues,
public seasons and one live market. Gate before 1.2: do testers send a second email unprompted?
