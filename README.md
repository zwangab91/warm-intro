# Warm Intro

An open-ended, single-player startup founder game. You type your own idea; Claude turns it into a
market (who buys, what they need, who invests, who you could hire), and every person in the world is
generated from that. You choose how you start, write real emails, get introductions, decide what to
build and who to hire. There is no finish line: the company lasts as long as the money does.

This is a prototype for trying the idea out. The simulation under it is small.

## Run it

```
npm install
npm test          # rules, red-team, world, start, open-ended and save tests
npm run sim       # balance report: node --import tsx test/sim.ts [runs] [bots] [start] [builtin|custom]
node --import tsx test/long.ts careful side   # what two years look like
npm run build     # writes dist/index.html, one self-contained page
```

`dist/index.html` opens straight from disk. Published as a Claude artifact it can ask Claude to make
a world from an idea, read emails and word replies (the `sample` capability). Without Claude only the
built-in example world can be played (a restaurant bookkeeping startup, ten of whose people are
hand-written), on the pattern reader and scripted replies, with the same rules.

## What is open, and what is fixed

Open:

- **The idea.** `marketPrompt` asks Claude for one JSON object describing the market. `sanitizeMarket`
  reduces whatever comes back to bounded strings in known slots (a `Market`); no number the rules use
  comes from the model. `generateWorld(seed, market)` then builds 51 people from it, and mints more
  whenever the player searches, a role is posted, or the world needs a new lead.
- **The start.** Four presets (`STARTS`): a side project with a few customers, savings and a
  prototype, friends-and-family money with nothing built, or nights and weekends with a day job.
- **The people.** In a world made from an idea nobody is written in advance. Every person is stored
  in the save (`GameState.people`), so a save never depends on how people are generated.
- **The goal.** None. Closing a seed round is a milestone and the run goes on. Milestones record
  what happened. The only endings are an empty bank account and shutting the company down.

Fixed (the same in every world):

- The model of a business: something businesses pay for monthly, sold to small, mid-size and large
  buyers; five things to build, in fixed slots, with fixed costs; three roles to hire.
- One funding round (angels on SAFEs, then one seed lead). Nothing after it.
- People are assembled from Claude-written parts, not written one by one, and share ten voices.

## What a day is

- Four blocks (two with a day job). An email, a meeting or a search takes one. Unspent blocks become
  build points, and so does whatever your engineers add.
- Strangers skip about half the email they get. Someone who trusts you can introduce you; the other
  person then writes first.
- Customers need specific things. Saying the product has one before it ships is a promise the pilot
  checks.
- Signed customers decide again every 30 days. A weak product, a feature they still need, or a team
  looking after more than 15 customers per person loses them.
- Nobody leads a round for a founder who still has another job.

## How it is put together

| File | Job |
| --- | --- |
| `src/types.ts` | Game state as plain JSON, and the closed `EmailReading` type |
| `src/market.ts` | The `Market` content pack, the built-in one, the prompt, and `sanitizeMarket` |
| `src/world.ts` | Generator: the starting cast from a market, the who-knows-whom graph, minted people |
| `src/characters.ts` | The registry of everyone in the current world; the built-in world's ten people |
| `src/legacy2.ts` | The previous version's generator, kept only to open saves made by that version |
| `src/product.ts` | What can be built and what it costs |
| `src/reader.ts` | Pattern reader, injection patterns, claim extraction, `sanitizeReading` |
| `src/rules.ts` | Every decision. No model calls |
| `src/engine.ts` | State transitions: starts, send, end day, build, inbound, renewals, milestones, cards |
| `src/writer.ts` | Scripted replies per voice and decision, with market-neutral lines for custom worlds |
| `src/llm.ts` | Market, reader and writer prompts, and the checks on what comes back |
| `src/app.ts` | The desk: start sheet, inbox, people, product |
| `test/bots.ts`, `test/sim.ts`, `test/long.ts` | Bot players, the balance report, two-year runs |
| `test/standin.ts` | A stand-in for Claude's market answer (a dental-clinic startup) |

The model reads (email to labels), writes (decision to prose) and describes a market (idea to words
in slots). It never decides. Wording moves a score by at most 0.10; a lead investor's verdict uses
numbers only; money moves only through attachments and cards; claims are checked against the books;
text aimed at the game costs trust.

## Balance (100 seeds per bot, pattern reader, stand-in market, stop at the seed round or day 240)

| Start | careful: round closed, median day | one email a day | overpromiser | sloppy goes broke |
| --- | --- | --- | --- | --- |
| Side project | 100%, day 41 | 100%, day 54 | 95%, day 59 | 99% |
| Savings | 100%, day 60 | 100%, day 67 | 96%, day 107 | 98% |
| Friends and family | 100%, day 71 | 100%, day 78 | 99%, day 130 | 2% |
| Day job | 100%, day 102 | 100%, day 104 | 86%, day 169 | 47% |

The built-in world from the side-project start is as before: careful 100% by day 35.
Bots that lie about numbers, write to the game, or spam never close a round.

Two-year runs (`test/long.ts`, careful bot, team of two): revenue reaches about $45K a month and the
company holds about 68 customers, churning the rest, because two people cannot look after more.

Known weak points: attentive play is still too safe (careful bots never go broke); after the seed
round there is nothing new to do with the money except hire; it is still mostly typing.

## Not built yet

Live calls, delegation to hires, people written one by one by Claude, rivals and news, later funding
rounds, products that are not monthly software for businesses.
