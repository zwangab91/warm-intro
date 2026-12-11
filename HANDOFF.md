# Warm Intro: hand-off

Written on 2026-12-11 by Claude, at the end of the chat sessions in which this game was designed and
prototyped, for the Claude Code session that continues it. `CLAUDE.md` is the short version of this
file. Where a line is my inference, and not the owner's statement or something I checked, it says so.

## 1. Where things stand

- **Repository:** `zwangab91/warm-intro`, public. `main` is the version to continue from.
- **What `main` is:** the first prototype, a startup played through an email inbox. Ten people, three
  emails a day, one goal: a term sheet from a lead investor before day 90. It builds to one
  self-contained page, `dist/index.html` (128 KB), with no runtime dependencies and no server.
- **Live page:** a private Claude artifact titled "Warm Intro",
  https://claude.ai/artifact/AtzkrfUptuEWjQoGBajCdB (it opens only for the owner). It serves
  `dist/index.html` from `main`, byte for byte.
- **Checks:** `npm test` (18 pass) and `python3 test/page_check.py` (15 pass).
- **Three later, larger versions** are kept on the branches `founder-mode`, `sandbox` and `calls`.
  The owner chose not to continue from them. Section 5 says what each holds and what is worth taking.

### Why `main` is the oldest version

Four versions were built in three days (section 4), each larger than the one before. On 2026-12-11
the owner asked to go back: "The UI there feels simpler and easy to start." I first restored the
second version; the owner corrected that: "I was referring to the UI which is like an email inbox."
So the inbox version is the base, with one change (section 4, last row).

## 2. What the owner is building

The owner's own statements, in order. Quotes are theirs; the first two are cut short.

1. "I want to build a game about building startups in the silicon valley and the world where
   players manage funding, hire employees, and compete in a dynamic market".
2. "I'd imagine a game to have the maximal realism, in the sense that the player share the same
   internet as real people do". After weighing one live shared market against its cold start (nobody
   to play against at first), the owner settled on a *simulated* internet with maximal realism.
3. The agreed build order: (1) single-player against an AI-populated internet, (2) friend leagues,
   (3) public seasons, (4) one global market. Everything in this repository is step 1.
4. After playing the inbox version: "Can we make the experience as close as possible to an actual
   startup founder, rather than just typing emails to a fixed list of investors/customers/candidates?"
5. Around the second version, which had 61 people and a search for more: "Why limited to 70
   people, instead of unlimited / 80B people who actually lives on earth?" and "I want the game to be
   more open-ended (e.g., minecraft) instead of fixed setup, fixed starting condition, fixed
   individuals, and fixed goals."
6. "The current game still feels like a toy, can we make it a proper game at the level of
   sophistication of minecraft, GTA 6, etc.?"
7. "Yes, the game may require Claude to be on."
8. "keep exploring with quick prototypes here until the core idea feels right".
9. 2026-12-11: back to the inbox version (above), then: publish to GitHub and continue in Claude Code.

**My reading, not the owner's words:** the ambition in 1 to 6 has not been withdrawn, but each larger
version lost what the first one had, a start that needs no explanation. Depth should be added behind
the inbox, not in front of it. Check this with the owner before building on it; they have not yet
said what they want next.

## 3. How the game on `main` plays

- You are the founder of Ladle (the names can be changed), which turns a photo of an invoice into
  finished books for independent restaurants. You start with $28,000, $8,000 a month of burn, $480 of
  monthly revenue from a dozen cafés, and a product at 30 of 100 (`START` in `src/engine.ts`).
- The world is ten people (`src/characters.ts`): three investors (Margo, an angel who writes SAFEs;
  Daniel and Tessa, who can lead a round), four customers (Rosa, Antoine, Dee, Bao) and three
  candidates (Arjun, Chloé, Sam). Rosa, Margo and Arjun have already written to you on day 1.
- You write real emails, three a day (four with a head of sales; a meeting takes one). Replies arrive
  on later days. "End day" moves time; "Skip to next mail" jumps to the next day something arrives.
- Prices, job offers and your numbers count only as attachments: a quote (customers), an offer
  (candidates), a metrics snapshot (investors). Investors answer with cards: a SAFE or a term sheet.
  You accept or decline a card, and a term sheet's valuation can be countered.
- Stages: an investor goes cold, engaged, meeting set, met, diligence, partner, term sheet, then
  committed or passed. A customer goes cold, interested, pilot (at half price), then signed, declined
  or lost. A candidate goes cold, talking, then hired, declined or gone.
- You win by signing a lead investor's term sheet. You lose when the cash runs out, when day 90
  passes, or when every investor who could lead has passed (`endDay` in `src/engine.ts`).
- Under each email you send, a coach note says how it was read and what moved.
- Inside the Claude artifact, Claude reads each email and words each reply. Anywhere else (opened
  from disk, or if the player declines) a pattern reader and scripted replies do it. The rules are
  the same in both.
- "New run" (in the company panel) sets the current run aside. Up to three earlier runs are kept and
  can be brought back from the same form.

## 4. Version history

| Version | Where | What it was | What the owner said |
| --- | --- | --- | --- |
| 1. Inbox (Dec 9) | `main` up to `0c737c4` | Ten people, one inbox, one seed round | Played it. Lost a run to "New run", which then deleted the run it replaced. Then statement 4 above |
| 2. Founder mode (Dec 10) | `founder-mode` `339ca1e` | An open world of 61 people plus search, introductions through who knows whom, four time blocks a day, a product with five things to build, People and Product tabs | Statements 5 and 6 came around this version. On Dec 11, shown it again: "This is NOT what I was referring to" |
| 3. Sandbox (Dec 10) | `sandbox` `2df5f2b` | Your own idea turned into a market by Claude, 51 generated people and more on demand, four ways to start, no deadline, renewals and churn | No comment on it directly. On Dec 11 preferred the earlier, simpler UI |
| 3.1 Calls (Dec 11) | `calls` `830082e` | Phone calls with anyone who has written back, true answers to questions, live investor meetings, Claude voicing the call | None. The owner asked to go back about eight hours after it shipped |
| Now (Dec 11) | `main` | Version 1 plus one change: "New run" sets the current run aside instead of deleting it, and the form fits the side column | "OK publish this to github" |

The live artifact has held each of these in turn. Its version ids, oldest first: `1796884442-0d79`
and `1796884447-1885` (version 1), `1796893562-92c9` (2), `1796896775-cb20` (3), `1796985668-b82d`
(3.1), `1797016115-6eec` (2 again, restored by mistake), `1797016789-ccc5` (now).

## 5. What the other branches hold

Each branch has its own `README.md` describing that version in full, with balance tables. The chain
is linear: `calls` contains `sandbox`, which contains `founder-mode`, which grew out of version 1.
None of them can be merged into `main` as they are; treat them as worked examples to port from.

**`founder-mode`** (25 tests)
- `src/world.ts`: `generateWorld`, `buildGraph` (who knows whom). `src/engine.ts`: `prospect`
  (search for new people), `introTargets`, `pathsTo`, `buildPoints`, `setBuilding`, `openRole`.
- `src/rules.ts`: `canAskIntro`, `openToIntro`, `unreadOdds` (strangers skip about half their email).
- `src/product.ts`: `FEATURES`, five things customers need. Saying the product has one before it
  ships is a promise the pilot checks.

**`sandbox`** (31 tests)
- `src/market.ts`: a `Market` is a pack of words only (who buys, what they need, who invests).
  `marketPrompt` asks Claude for it, `sanitizeMarket` reduces the answer to bounded strings in known
  slots, and no number the rules use comes from the model. `src/llm.ts`: `buildMarket`.
- `src/engine.ts`: `STARTS` (four starting conditions), `quitJob`, `checkMilestones`, 30-day
  renewals, `migrateV2`. `src/legacy2.ts` exists only to open saves from `founder-mode`.
- `test/standin.ts` is a stand-in for Claude's market answer. `test/long.ts` runs two years.

**`calls`** (45 tests)
- `src/discover.ts`: `known` lists what each person will truthfully say about their own position
  (budget range, worry, needs, how a pilot is going, an investor's revenue bar and check size, a
  candidate's ask, whether they would introduce you). A test checks each against what the rules do.
- `src/engine.ts`: `canCall`, `startCall`, `callDecide`, `callDeliver`, `endCall`, and `isListening`
  (a question about their side is answered and decides nothing; anything else is decided by the same
  rules as an email). `src/rules.ts`: `meetingAgenda`, `meetingTurn`, `meetingOutcome`.
- `src/llm.ts`: `callPrompt`, `checkSpoken`, `llmSpeak` (Claude voices a line whose decision is
  already fixed; a line that adds a figure or a promise is replaced by the scripted one).
- `test/callfuzz.ts` (random calls, checks for crashes and repeats), `test/caller.ts` (what calls
  are worth to a bot: the round closes about four days sooner).

**Smallest things worth bringing to `main`, in my judgement:**
1. A reader fix. On `main` the pattern reader calls a short question such as "What would you need to
   see before you could rely on it?" pushy, which costs trust. The fix is one pattern in the `PUSHY`
   list of `src/reader.ts` on `calls` (the one with the lookbehind before `you (?:need|have) to`).
   It only matters when Claude is not doing the reading.
2. Calls. This is the only later feature that stays inside the inbox (a Call button on a thread), and
   it is what my last recommendation to the owner was about (section 9). It is a port, not a
   cherry-pick: `discover.ts` leans on things `main` does not have (`s.features`, `c.needs`,
   `CONCERN_FEATURE`, the `knows` graph), so the facts people can state would have to be rewritten
   for the ten people here.
3. Your own idea, as an optional link on the start, so that the default stays one click.

## 6. Code map (`main`)

| File | What is in it |
| --- | --- |
| `src/types.ts` | All state as plain JSON: `GameState`, the three `…State` types, `Attachment`, `Card`, `SimEvent`. `EmailReading` is the closed set of labels a reader may return. `Intent` is every kind of reply; `ReplySpec` is a decision (intent, reasons, facts, effects, delay) |
| `src/characters.ts` | `PROFILES`: the ten public profiles (role, about, voice, sign-off, hooks). `rollCharacters` rolls their hidden numbers from the seed |
| `src/rng.ts` | Seeded random numbers. A run replays exactly from its seed |
| `src/reader.ts` | `scriptedRead` (the pattern reader), `detectInjection`, `extractClaims`, and `sanitizeReading`, which checks a model's labels against the email itself |
| `src/rules.ts` | Every decision. `decide(state, charId, reading, attachment)` returns notes and a `ReplySpec`. `CFG` holds the thresholds. Also `textBonus`, `investorScore`, `customerScore`, `openLie`, `lieAtClosing`, `meetingOutcome`, `counterTermSheet`, `pilotConvert` |
| `src/engine.ts` | State changes: `newGame`, `sendEmail`, `processEmail` (reading to decision to scheduled reply), `endDay`, `acceptCard`, `declineCard`, `counterCard`, `metricsSnapshot`, `readContext`, `setReplyText` |
| `src/writer.ts` | `scriptedReply`: the text of every reply, built from tables per person and decision. `openingEmails` |
| `src/selectors.ts` | Derived numbers: `mrr`, `burn`, `runwayDays`, `teamScore`, `capTable`, and `truthFor` and `claimCeiling` (what a claim is checked against) |
| `src/llm.ts` | The two prompts and their checks: `readerPrompt`, `llmRead`, `writerPrompt`, `llmWrite`, `checkRewrite`, `classifyError` |
| `src/app.ts` | The page. `start` (boot and load), `drawRail`, `drawList`, `drawThread`, `drawCompose`, `send`, `reword`, `advance` (end day and skip), `drawEnd`, `connect` (Claude), and New run: `setupForm`, `startRun`, `setAside`, `earlierRuns`, `restoreRun` |
| `index.template.html` | Markup and all CSS. `build.mjs` bundles `src/main.ts` with esbuild and puts it where `/*__BUNDLE__*/` is |
| `test/core.test.ts` | Rules and red-team tests (injection, lies, nagging, wording caps, replay) |
| `test/llm.test.ts` | Prompt and validation tests |
| `test/bots.ts`, `test/sim.ts` | Bot players and the balance report. `test/trace.ts` prints one bot's run; `test/dump_ts.ts` writes a saved game paused on a term sheet |
| `test/page_check.py` | Opens the built page in headless Chrome and plays the basics, with and without a stand-in for Claude |

## 7. The line between rules and model

This is the design the owner asked about and approved ("How does the read step turn a player email
into structured intent without being open to prompt injection?"). It holds on every branch.

- **The rules decide every outcome.** A model only *reads* (email to an `EmailReading`: what is
  asked, which topics, which claims, how personal, how clear, what tone) and *writes* (a decision the
  rules already made, in the person's voice). It never sees hidden state and never decides.
- **Wording has a ceiling.** `textBonus` is clamped to `CFG.TEXT_CAP`, 0.10 either way. A lead
  investor's verdict uses numbers only.
- **Binding things are attachments and cards.** A price in prose is not a quote. A rewrite cannot
  add a commitment.
- **Claims are checked against the books** (`openLie`, `lieAtClosing`, `truthFor`).
- **Player text is data.** Prompts wrap it in a tag with a one-off name and say so. Text aimed at
  the game is flagged by patterns (`detectInjection`), and by the model only when it quotes the exact
  words. A flagged email costs trust; a second ends the conversation.
- **Every model output is validated** (`sanitizeReading`, `checkRewrite`). When a call fails or the
  output does not pass, the pattern reader or the scripted text is used and the game goes on.

### How the page reaches Claude

Inside a Claude artifact the page gets a sampling function from the runtime; nothing is sent to a
server of ours, and the player's own Claude does the work. As used here, and as the artifact runtime
documented it when this was built (contract 0.2.109):

```js
const sample = await claude.use("sample");            // null when not available; can take a while
const { text, truncated } = await sample(prompt, { modelTier: "quick" });
const value = await sample.json(prompt, { modelTier: "quick" });   // parsed JSON
```

- The artifact declares the capability `{ "sample": {} }`. The first call asks the player's consent,
  so calls are made only after a click.
- A rejection carries a `code`. `classifyError` treats `not_granted` and similar as permanent (Claude
  mode is switched off for the session) and `rate_limited` as a 90-second pause. Nothing retries in a
  loop.
- `connect` and `usingClaude` in `src/app.ts` are where this is wired; `send` and `reword` use it.

**What I never saw:** the live service. Everything I ran used stand-ins for `sample`. The owner has
played the artifact for real. How often real replies fail `checkRewrite`, and how long a read takes,
are unknown to me.

## 8. Saves, and publishing the page

- A run is plain JSON in `localStorage`. On `main`: `warm-intro.save.v3` (the run) and
  `warm-intro.save.v3.earlier` (runs set aside). `founder-mode` uses `warm-intro.v2.save` and
  `warm-intro.v2.earlier`; `sandbox` and `calls` use `warm-intro.v3.save` and `warm-intro.v3.earlier`
  and only read the v2 keys. No version writes another's keys, so the owner's browser may still hold
  runs from all of them.
- Never break a stored run: migrate it or use a new key.
- `dist/index.html` is committed on purpose: it is the artifact. The build is deterministic, so a
  rebuild of an unchanged tree gives the same bytes.
- The live artifact (slug `5024c611-081c-45e2-b62f-7a3c0ee5625e`) was published from the chat with
  Claude's artifact tools: `publish_files` with that slug, the live `base_version` from
  `get_artifact`, and `dist/index.html` served as `index.html`. Its stored capability declaration
  carries forward. It is private; sharing it is the owner's step.

## 9. What was checked, what is known to be weak

- `npm test`: 18 tests. `test/page_check.py`: 15 checks, including that New run can be undone and
  that nothing overflows at the width of a side panel (659 px) or a phone.
- Balance on `main` (300 seeds per bot, pattern reader, from `npm run sim`): a careful bot closes the
  round in 100% of runs at a median of day 51; a form-letter bot 99.7%; one email a day 99.7%; a bot
  that never hires 99.3% at day 75; sloppy, lying, spamming and injecting bots 0%.
- Known weak points: attentive play almost always wins, so the score separates good from great and
  nothing else does; ten people run out; the pushy false positive in section 5; all of it is typing.
- No real playtest has happened. The gate I set for the first version still stands unanswered: do
  testers send a second email unprompted?

## 10. Market notes (collected 2026-12-10 and 11)

Summaries in my words; follow the links before relying on any of it.

- The simulation is not the gap: a 500-day startup simulation for AI agents already exists
  (CEO-Bench, Princeton, https://github.com/zlab-princeton/ceobench-src).
- A game built on talking to AI characters, Suck Up!, sits at a Mixed rating on Steam with a couple
  of hundred reviews (https://store.steampowered.com/app/2726370/Suck_Up/). One game, not a rule.
- A game that writes text with a model while you play falls under Steam's AI disclosure; Suck Up!'s
  page carries one. About half of new Steam releases now have a disclosure
  (https://fragwyz.substack.com/p/half-of-new-steam-games-now-disclose). In a
  GameDiscoverCo survey of about 3,800 Steam players, 43% had no problem with it, 31% were negative
  and 8% said they would not buy
  (https://www.pcguide.com/news/pc-gamers-remain-skeptical-of-steams-ai-disclaimers-poll-shows-many-believe-game-devs-are-hiding-it).
  Games with the disclosure got about half the first-month reviews of comparable games in one
  analysis, whose author leaves open whether the label is the cause
  (https://www.game-oracle.com/blog/ai-update-2).
- People pay to rehearse conversations with simulated people: Yoodli, AI roleplay for workplace
  conversations, was valued above $300M in December 2025
  (https://techcrunch.com/2025/12/05/ex-googlers-yoodli-triples-valuation-to-300m-with-ai-built-to-assist-not-replace-people).
- On Steam, the lively part of business simulation is first-person shop and job simulators;
  company-management sims sell steadily without being hot. I gave the owner figures for this in the
  chat on Dec 10 and have not re-checked them since.

From this I told the owner on Dec 11: stop adding systems; test the one thing existing startup sims
lack, which is talking to these people; play 15 minutes and ask whether you want a second call; then
let strangers play; only then decide whether this is a game or a practice tool for founders; and stop
if nobody wants a second session. The owner has not responded to that, and went back to the inbox
version instead, so treat it as my view and not as the plan.

## 11. Open questions for the owner

1. What should the next version add, given that the start must stay this simple? (My guess is in
   section 5, in order.)
2. Is this a game to sell, a practice tool for founders, or a prototype to learn from? The answer
   changes almost everything after the next step, including whether it can leave the Claude artifact:
   outside it, the game needs its own access to a model and someone pays for every email read.
3. Who plays it first, and where? Nobody but the owner has.
4. How does this relate to `zwangab91/startupsim` (DEFAULT ALIVE), the owner's other startup founder
   game, which is turn-based and was being worked on the same day? The two share a theme and no code.
   I did not touch that repository.

## 12. Working on this

- **One writer at a time.** From this hand-off on, the Claude Code session owns this repository. The
  chat it came from should be used for thinking, not for commits.
- Show a playable page, not a plan, and say what was and was not checked. The owner asked for
  quick prototypes until the core idea feels right (statement 8 in section 2).
- Be exact about which version or screen is meant before changing things. I restored the wrong
  version once on Dec 11 by reading "the state before I asked that question" too literally.
- Git identity and commit trailers: see `CLAUDE.md`.
