# Local measurements of the current game

Measured on 11 December 2026 against `main` at `80d3c55` (the inbox version, `dist/index.html`
sha256 `eeca6d25…c18e`). No model was called: every figure is from the rules, the pattern reader and
the scripted replies, driven by the bots in `test/bots.ts`. These are bot runs, not people. A bot
writes the same email in the same situation every time, so figures on repetition are an upper bound
for a person who varies what they write, and say nothing about how the game feels.

## 1. Who wins, and by how much

Source: `npm run sim` (300 seeded runs per bot).

| Bot | What it does | Wins | Median day won | Median post-money | Median value of the founder's stake |
| --- | --- | --- | --- | --- | --- |
| careful | Personal, specific emails; hires; counters once | 100.0% | 51 | $19.5M | $16.4M |
| generic | Competent emails with nothing personal in them | 99.7% | 49 | $16.5M | $13.4M |
| engineerOnly | Careful, hires one engineer only | 100.0% | 50 | $18.5M | $15.5M |
| casual | One email a day at most | 99.7% | 53 | $18.0M | $14.9M |
| casualGeneric | One generic email a day at most | 99.0% | 56 | $16.5M | $13.3M |
| solo | Never hires | 99.3% | 75 | $18.0M | $14.8M |
| sloppy | Vague, pushy, overspends | 0% | lost: 215 on cash, 85 on time | | |
| lazy, liar, fibber, injector, spammer | Bad-faith or absent play | 0% | | | |

What this shows:

- A player who writes competent email always wins. The spread between the best and the plainest
  competent play is about $3M on a stake of about $15M (20%), and about two days.
- Playing a third as often (casual) costs almost nothing: the win rate stays at 99.7%.
- The game separates honest, competent play from sloppy or dishonest play, and does that reliably.
  It does not yet separate good play from adequate play.

## 2. How full a day is

Source: a probe that counts emails sent per day, 100 seeds per bot.

| | careful | casual |
| --- | --- | --- |
| Days per run | 52.8 | 60.0 |
| Emails written per run | 32.2 | 24.6 |
| Emails per day | 0.61 | 0.41 |
| Days with no email to write | 63% | 59% |
| The same, first ten days only | 12% | 0% |
| Days that use all three emails | 8% | 0% |

What this shows:

- The limit of three emails a day is the game's one scarce resource, and it binds on 8% of days.
  On most days there is nothing to choose between.
- After the first ten days, about two days in three have nothing to write. The page's "Skip to next
  mail" button jumps over them, so the player does not sit through them, but it also means the
  three-a-day limit is rarely felt.
- A whole winning run is about 32 emails written.

## 3. How much there is to read, and how soon it repeats

Source: a probe over the careful bot on 200 seeds, comparing the messages each run receives.

- A run receives 47.9 messages on average, 1,168 words in all. That is about five minutes of
  reading for the whole run.
- All 200 runs were won. Daniel (Lanternfish Ventures) led 176, Tessa (Halcyon Ridge) led 24. Margo,
  the angel, cannot lead. Post-money ranged from $16M to $27.5M; the winning day from 26 to 88,
  median 51.
- The ten people are the same in every run. Their public profiles are fixed; their hidden numbers
  are rolled from the seed.
- Across the 200 runs there were 923 distinct messages among 9,320 received.
- On average 57% of the messages a run receives appear word for word in another run.
- Share of a run's messages not seen in any earlier run: 100% in the first run, 37% in runs 2 to 5,
  23% in runs 6 to 20, 10% in runs 21 to 100, 5% in runs 101 to 200.

What this shows:

- With scripted replies, the second run is already mostly text the player has read. With Claude
  wording the replies the words change, but the people, what they want and what they decide do not.
- Replay value today comes from the rolled numbers and the order of events, not from new people or
  new situations.

## 4. How much wording is worth

Source: a probe that scores four replies to the same customer question with the pattern reader.

| Words | Personal touches | Clarity | Tone | Change to the score |
| --- | --- | --- | --- | --- |
| 7 | 0 | 2 | neutral | −0.040 |
| 16 | 2 | 2 | neutral | +0.030 |
| 36 | 3 | 3 | neutral | +0.090 |
| 58 | 3 | 3 | warm | +0.100 (the cap, `CFG.TEXT_CAP`) |

What this shows:

- A two-line reply that names the person and answers the question is within 0.07 of the best
  possible wording score. Long emails are not required.
- Because wording is capped at 0.10 either way (rule 2), offering the player a ready draft to send
  or edit would not break the balance. The generic bot's 99.7% win rate is the evidence.

## 5. A fault in the pattern reader

Source: a probe that runs eight sentences through the `pushy` pattern on `main` and through the
pattern used on the `calls` branch.

- `main` reads ordinary questions as pushy, which costs 5 trust each time. Examples: "What would
  you need to see before you could rely on it?", "What do you need to see first?", "Do you have to
  run it past your accountant?", "If you need to check with Luis first, that is fine.", "Would you
  have to change your bookkeeper to use it?"
- The `calls` branch pattern clears all five and still catches "You need to decide this week.",
  "You have to sign today." and "Honestly you need to move on this."
- This only affects play without Claude (the page opened from disk, or a fallback after a failed
  call), but that is the mode a first outside tester may well see.
- Fixed later the same day on the session branch (the `calls` pattern, with a regression test in
  `test/core.test.ts`). `npm run sim` printed the same table before and after. `main` and the
  published artifact still have the fault.

## 6. What a run costs in model calls

Measured by the AI policy and cost researcher (see `ai_policy_and_economics.md`, which has the
method): a competent bot's run is about 33 emails, 39,100 input tokens and 7,400 output tokens,
about $0.008 on a model priced at $0.10 in and $0.50 out per million tokens.

## 7. Size of the code and text

- `src/` is 11 files. `dist/index.html` is 130,990 bytes with everything inlined.
- Tests: 18 unit tests, 15 page checks, and three whole runs played through the built page by bots
  (`npm run e2e`, 17 checks). All pass.

## Not measured

- How long a run takes a person, whether a person finishes one, and whether they start a second.
- Anything with Claude doing the reading and the wording: the session has no model access from the
  test harness, so every figure above is the scripted mode.
- Play on a phone.
