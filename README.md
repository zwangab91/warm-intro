# Warm Intro

A single-player startup founder game. You work an open world of invented investors, customers and
candidates: search for people, get introductions, write real emails, decide what to build, and try
to close a seed round before day 90.

## Run it

```
npm install
npm test          # rules, red-team, open-world and model-layer tests
npm run sim       # balance report: bot players over many seeds
npm run build     # writes dist/index.html, one self-contained page
```

`dist/index.html` opens straight from disk. Published as a Claude artifact it can also ask Claude to
read emails and word replies (the `sample` capability); without that it runs on the pattern reader
and scripted replies, with the same rules.

## What a day is

- Four blocks. An email, a meeting or a search for new people takes one. Unspent blocks become
  build points for the product, and so does whatever your engineers add.
- The inbox holds the people you are talking to. Everyone else is under People: 61 at the start,
  and a search always finds four more, in any city. Found people are stored in the save.
- Strangers skip about half the email they get (more for funds, groups and chains). Someone who
  trusts you can introduce you; the other person then writes first.
- Customers need specific things: setup, an audit trail, an export, a multi-location view, a
  security pack. Saying the product has one before it ships is a promise the pilot checks.

## How it is put together

| File | Job |
| --- | --- |
| `src/types.ts` | Game state as plain JSON, and the closed `EmailReading` type |
| `src/characters.ts` | Ten hand-written people and the registry of everyone in the current world |
| `src/world.ts` | Generator: the starting cast, the who-knows-whom graph, and people minted by a search |
| `src/product.ts` | What can be built and what it costs |
| `src/reader.ts` | Pattern reader, injection patterns, claim extraction, `sanitizeReading` for model output |
| `src/rules.ts` | Every decision. No model calls |
| `src/engine.ts` | State transitions: send, process, end day, build, inbound, prospect, cards, endings |
| `src/writer.ts` | Scripted replies per voice and decision |
| `src/llm.ts` | Reader and writer prompts, and the checks on what comes back |
| `src/app.ts` | The desk: inbox, people, product |
| `test/bots.ts`, `test/sim.ts` | Bot players and the balance report |

The model reads (email to labels) and writes (decision to prose). It never decides. Wording moves a
score by at most 0.10; a lead investor's verdict uses numbers only; money moves only through
attachments and cards; claims are checked against the books; text aimed at the game costs trust.

## Balance (150 seeds per bot, pattern reader)

| Bot | Wins | Median close | Emails | Notes |
| --- | --- | --- | --- | --- |
| careful | 100% | day 36 | 69 | researches fit, asks for introductions, builds before promising |
| generic wording | 100% | day 40 | 71 | lower valuation |
| no introductions | 98.7% | day 38 | 63 | |
| no research | 100% | day 39 | 85 | writes to poor fits too |
| overpromiser | 87% | day 41 | 75 | loses about six customers to broken promises |
| one email a day | 100% | day 51 | 50 | |
| sloppy, lazy, liar, fibber, injector, spammer | 0% | | | |

Still too forgiving for attentive play, and a run takes a lot of typing. Both are tuning jobs.

## Not built yet

Live calls (pitch meetings, customer calls, interviews as real-time conversations), starting from
your own idea, Claude-written backgrounds for people found by a search, rivals and a news feed.
