# LLM-native games and AI-character games, 2023 to December 2026: what exists, how it sold, how long players stayed, and what failed

State of things as of 2026-12-11. Scope: games whose core play depends on a language model at run time, plus the adjacent AI-character apps, agent-society simulations and business-running benchmarks.

**How to read these notes**

- Labels on figures: **[official]** is a company's own statement, filing or store page. **[Steam data]** is read from Steam's public store, review and player-count endpoints on 2026-12-11 at about 21:00 UTC. **[my computation]** is a number I derived from that Steam data, with the method stated. **[third-party estimate: name]** names the estimator. **[secondary: name]** is a publication reporting figures it did not originate. **[search summary]** is a figure I saw only in a search-result summary and could not read on the page itself. **[user review]** is one player's dated Steam review.
- Steam review counts: "all purchasers" covers every language and includes keys bought outside Steam. Steam's headline score uses Steam purchasers only, so both are shown where they differ. Endpoint used: `https://store.steampowered.com/ajaxappreviews/<appid>?json=1&language=all&purchase_type=all&num_per_page=0&filter=all`. Live players come from `https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=<appid>` and are one snapshot, not a peak.
- Reviewer playtime is computed over every public review of a game (hours when the review was written, and lifetime hours on 2026-12-11). Reviewers are not a random sample of buyers: they lean toward engaged or annoyed players.
- Keyword shares in reviews are my own rough regular-expression counts over English review text. They are noisy and are useful only for ranking complaints within a game.
- Limit on this research: the session's shared web-search budget ran out after about 14 of my searches. Everything after that came from reading known pages directly, Steam's public data, SteamSpy and arXiv. That is why there are no YouTube, Twitch or TikTok view counts here. More searching needs a follow-up request or a raised search limit.

## 1. Catalogue of notable titles: developer, platform, date, price, players or sales, reception

### Takeaway

The category is real but commercially small. The best-selling standalone LLM-native game with an official figure is AI2U, at over 100,000 copies across all platforms (October 2026), and most others have a few hundred Steam reviews. The audiences in the millions were reached by free web, Discord and mobile titles (Infinite Craft, Death by AI, Status) or by mainstream games where the language model is a side feature (inZOI, Where Winds Meet, Fortnite, PUBG).

### Cited Findings

#### Standalone LLM-native games on Steam [Steam data, 2026-12-11]

"n/p" means not pulled.

| Title | Developer / publisher | Steam release | US price | Reviews, all purchasers | Reviews, Steam purchasers | In game at pull |
|---|---|---|---|---|---|---|
| [AI2U: With You 'Til The End](https://store.steampowered.com/app/2880730) | AlterStaff / AlterStaff, Neverland Entertainment | Early access (first reviews January 2025); 1.0 on Aug 12, 2026 | $14.99 list ($8.84 at 41% off that day) | 3,103, 88.0% positive (Very Positive) | 2,818, 87.8% | 171 |
| [Whispers from the Star](https://store.steampowered.com/app/3730100) | Anuttacon | Aug 14, 2025 | $9.99 | 1,698, 80.6% (Very Positive) | 1,669, 80.9% | 1 |
| [AI Dungeon](https://store.steampowered.com/app/1519310) | Latitude | Jul 28, 2022 (older) | no price shown | 796, 51.1% (Mixed) | 278, 39.2% (Mostly Negative) | 2 |
| [AI Roguelite](https://store.steampowered.com/app/1889620) | Max Loh | First reviews March 2022; release date shown as Oct 25, 2023 | $14.99 | 657, 82.8% (Very Positive) | 627, 82.8% | 45 |
| [Pick Me Pick Me](https://store.steampowered.com/app/3189430) | Optillusion | May 28, 2025 | free | 540, 64.3% (Mixed) | n/p | n/p |
| [Doki Doki AI Interrogation](https://store.steampowered.com/app/2844700) | YAMADA | May 24, 2024 | $3.49 | 518, 81.5% (Very Positive) | 487, 81.3% | n/p |
| [SQUARE ENIX AI Tech Preview: The Portopia Serial Murder Case](https://store.steampowered.com/app/2280000) | Square Enix | Apr 23, 2023 (older) | free | 479, 16.1% (Very Negative) | n/p | n/p |
| [Uncover the Smoking Gun](https://store.steampowered.com/app/2492290) | ReLU Games / ReLU Games, KRAFTON | Jun 23, 2024 | $19.99 | 469, 96.2% (Very Positive) | 434, 96.5% | n/p |
| [Vaudeville](https://store.steampowered.com/app/2240920) | Bumblebee Studios | Early access July 2023; 1.0 on Nov 28, 2025 | $19.99 | 343, 50.1% (Mixed) | 287, 47.7% | 0 |
| [Suck Up!](https://store.steampowered.com/app/2726370) | Proxima | Oct 1, 2025 (sold on the developer's site from 2023) | $16.99 | 311, 57.9% (Mixed) | 236, 61.9% | 3 |
| [DREAMIO: AI-Powered Adventures](https://store.steampowered.com/app/2795060) | Oleg Skutte | Mar 5, 2024 | $9.99 | 203, 86.7% (Very Positive) | n/p | 9 |
| [1001 Nights Demo](https://store.steampowered.com/app/2782660) | Ada Eden | Demo Oct 23, 2024; the full game, [Book of Infinity: 1001 Nights](https://store.steampowered.com/app/2542850), is "To be announced" | free demo | 135, 90.4% (Very Positive) | n/p | n/p |
| [Millennium Whisper](https://store.steampowered.com/app/3156240) | Parable Studios | Feb 14, 2025 | $11.99 | 94, 61.7% (Mixed) | n/p | n/p |
| [Retail Mage](https://store.steampowered.com/app/3224380) | Jam & Tea Studios | Nov 12, 2024 | $4.99 | 58, 77.6% (Mostly Positive) | 44, 79.5% | 0 |
| [Verbal Verdict](https://store.steampowered.com/app/2778780) | Savanna Developments | Mar 23, 2024 | $9.99 | 9, 100% | 9 | n/p |
| [Dead Meat](https://store.steampowered.com/app/2628740) | Meaning Machine | "2027" (unreleased) | none | 0 | 0 | n/p |

#### Launched on Steam in 2026 [Steam data, 2026-12-11]

| Title | Developer | Release | US price | Reviews, all purchasers | What the store page says it is |
|---|---|---|---|---|---|
| [吾皇万岁](https://store.steampowered.com/app/3634340) | AI GAME STUDIO | Jun 5, 2026 | $4.99 | 465, 69.2% (Mixed) | Rule as "a young monarch" of an ancient Chinese dynasty; "Each vermilion note harbors danger" |
| [Astrobuilder](https://store.steampowered.com/app/3105960) | wastudio | Aug 13, 2026 (first reviews May 26, 2026) | $14.99 | 371, 88.1% (Very Positive) | "An AI-driven space management RPG" with "600+ NPCs whose lives and relationships evolve over time" |
| [Magi Scapes](https://store.steampowered.com/app/2990190) | AutoGame | Oct 28, 2026 | $13.99 | 210, 68.1% (Mixed); last 30 days 21 up, 19 down | "A pixel-art sandbox with deeply customizable AI NPCs" |
| [Saga & Seeker](https://store.steampowered.com/app/3522640) | Dagdoria Studio | Feb 26, 2026 | $9.99 | 184, 56.5% (Mixed) | A "storycrafting game" generating tales with chosen characters |
| [AI Society](https://store.steampowered.com/app/4468180) | b8ve | Mar 20, 2026 | $9.99 | 30, 60.0% (Mixed) | Build a town or run a game studio "staffed by AI characters"; "Runs 100% locally on your machine" |
| [Hostage Down](https://store.steampowered.com/app/4596790) | Pooandplay | Jun 10, 2026 | $9.99 | 1 | Negotiate a ransom by microphone |
| [ZeroOne Terminal](https://store.steampowered.com/app/4249890) | Jolt | Feb 1, 2026 | $4.99 | 1 | "Learn to predict which startups win by investing in hundreds of startups over 20 years of tech history. Interrogate founders" |

#### What developers disclose on Steam about AI at run time [official, store pages read 2026-12-11]

Steam store pages carry an "AI Generated Content Disclosure" written by the developer, and some now also carry a line naming the outside AI service the game connects to.

- Suck Up!: "Players interact with AI characters using their voice, and the AI responds in real time based on tone and strategy." Connects to "ChatGPT from OpenAI". — [Steam store](https://store.steampowered.com/app/2726370)
- AI2U: "None of the art assets in the game are AI-generated... In-game chat is dynamically generated using LLM and text-to-speech technology". Connects to "Azure OpenAI Service / Gemini LLM / Minimax TTS". — [Steam store](https://store.steampowered.com/app/2880730)
- AI Roguelite: "heavily uses AI to live-generate in-game content such as text, images, and sound effects. It also uses AI to make a variety of game mechanics decisions in real time." Connects to "Google Gemini". — [Steam store](https://store.steampowered.com/app/1889620)
- Retail Mage: "uses GenAI at run time in our game engine to power various gameplay mechanics... We did not use AI generation for any of our art assets, nor for the NPC customer motivations, personalities, or quests." — [Steam store](https://store.steampowered.com/app/3224380)
- 1001 Nights: "an adaptive LLM-based storytelling system... based on a language model called DeepSeek", drawing on "our original hand-written story frameworks by paid writers"; "All traditional game art assets are hand-crafted by our talented human artists." — [Steam store](https://store.steampowered.com/app/2542850)
- Saga & Seeker: "a generative text adventure. Its text contents are generated by AI in response to the player's text input." Connects to "Claude". — [Steam store](https://store.steampowered.com/app/3522640)
- ZeroOne Terminal: "Players interview AI-generated startup founders through free-form text dialogue." Connects to "OpenRouter". — [Steam store](https://store.steampowered.com/app/4249890)
- Pick Me Pick Me: the AI acts "as an NPC that players can interact with and attempt to date". Connects to "ChatGPT". — [Steam store](https://store.steampowered.com/app/3189430)
- Astrobuilder: "uses a large language model (LLM) in certain parts to reason about NPC behavior and provide strategic guidance." — [Steam store](https://store.steampowered.com/app/3105960)
- AI Society: "uses local generative AI (via Ollama) to power each character's behavior, dialogue, and decision-making... no data is sent to external servers." — [Steam store](https://store.steampowered.com/app/4468180)
- 吾皇万岁: "Integrated AI models enable free chat interactions with NPCs." — [Steam store](https://store.steampowered.com/app/3634340)
- Hostage Down: a language model "generates kidnappers' responses in real-time", with "strict moderation filters". — [Steam store](https://store.steampowered.com/app/4596790)
- Where Winds Meet: "AI-driven NPC text and voice chat that responds to player input in real time". — [Steam store](https://store.steampowered.com/app/3564740)
- inZOI: "a small language model (sLM) enables Zoi characters to exhibit autonomous behaviors and thought processes." — [Steam store](https://store.steampowered.com/app/2456740)
- Whispers from the Star: "fully voiced, AI-powered conversations and performances created in collaboration with an actor". — [Steam store](https://store.steampowered.com/app/3730100)
- MIMESIS carries no AI disclosure on its store page. — [Steam store](https://store.steampowered.com/app/2827200)

#### Per-title facts

**AI2U: With You 'Til The End, and its prototype Yandere AI Girlfriend Simulator (AlterStaff)**

- An escape-room game where each level has an AI-driven captor the player must persuade, out-puzzle or confuse. The store page describes "best yandere AI NPCs in this top-rated AI game". [official] — [Steam store](https://store.steampowered.com/app/2880730)
- "We've Sold Over 100,000 Copies Across All Platforms!" [official, 2026-10-01] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1845383656380783)
- Version 1.0 left early access on 2026-08-12, "more than three years since a certain yandere catgirl first locked players inside her apartment". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1840944183774818)
- The 2023 prototype was reissued on 2026-10-01 as a free add-on "running 100% locally on your own PC", needing "about 4GB VRAM for LLM only OR 10GB VRAM for both LLM and TTS". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1845383656380783)
- 1.33 million downloads, related videos near 500 million global views, an estimated $881K Steam gross [third-party estimate: SteamyData], and the producer's statement that lifetime revenue of about 5 million RMB did not cover development costs. [secondary: Huxiu reprint of a 扬帆出海 survey, 2026-10-01] — [Huxiu](https://www.huxiu.com/article/4894996.html). The 1.33 million downloads and the official 100,000 copies measure different things and I could not reconcile them.
- SteamSpy puts owners at 20,000 to 50,000 and median playtime at 514 minutes. [third-party estimate: SteamSpy, coarse brackets] — [SteamSpy](https://steamspy.com/app/2880730)
- Praise: "an escape room game where each level traps you with a different AI-powered yandere girl... either by solving puzzles hidden around the environment, sweet-talking your captor into helping you, or just gaslighting her so thoroughly she opens the door out of sheer confusion. All three are equally valid strategies." [user review, 2026-08-16, 1,153 found it helpful] — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/)
- Criticism: "It was uncensored now all the NSFW stuff has bee removed... now its just another chat bot with a few animations and locations" [user review, 2026-01-24, 445 helpful]; "The AI is a chatbot grafted ontop of the game... The AI has no awareness of the game world" [user review, 2026-07-17, 441 helpful]. — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/)

**Suck Up! (Proxima)**

- A comedy game: a vampire talks AI townspeople into letting them inside. "Talk to real AI characters, fool them into trusting you". [official] — [Steam store](https://store.steampowered.com/app/2726370)
- Sold from the developer's own website before Steam; the site still says "Suck Up! Early Access", lists modes Classic, Love Bites and Mic Drop, and lets website buyers claim a Steam key. [official, read 2026-12-11] — [playsuckup.com](https://www.playsuckup.com/). A reviewer dates the website sale to 2023: "I've had the game since 2023 when you had to buy it from the website." [user review, 2025-10-01] — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- Steam 1.0 on 2025-10-01 with a 15% launch discount. [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1811772772448251)
- No official sales figure found. Estimates for the Steam version only: about $77,000 revenue [third-party estimate: games-stats.com] — [games-stats](https://games-stats.com/steam/game/suck-up/); about 5.6K copies and $57.6K gross at "medium confidence" [third-party estimate seen in a search summary; attribution to Raijin not confirmed on the page] — [Raijin](https://raijin.gg/app/2726370/Suck_Up); owners 0 to 20,000 [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/2726370). None of these counts website sales from 2023 to 2025.
- Criticism: "THIS GAME IS ABANDONWARE ... the actual developer of the game had already moved on from the game LONG before the steam release" [user review, 2026-06-10, 57 helpful]; "The 1.0 is somehow worse... you can't actually fail a conversation anymore (and have the door slammed on you). It, instead, just keeps you in a perpetual and endless loop of stagnant conversation" [user review, 2025-10-02, 40 helpful]. — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- In English reviews, 38% use fun or funny words; among negative English reviews, 17.7% mention servers or latency, 16.5% price or cost, 10.1% repetition. [my computation, n=200 English reviews] — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)

**Vaudeville (Bumblebee Studios)**

- A detective game with real-time generated suspect dialogue: "an experimental whodunit game based on the latest AI technologies to generate dialogues in real time". [official] — [Steam store](https://store.steampowered.com/app/2240920)
- The developer on its early-access launch: "Seeing some of the biggest content creators in the world play it took us completely by surprise." [official, 2025-11-28] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1817483467040523)
- Built first on the hosted service Inworld, then rebuilt to run locally. The developer listed the hosted service's downsides: "high service costs, the need for an internet connection, the risk of outages or sudden discontinuation, and, most importantly, the fact that the service is like a black box to us". [official, 2024-10-03, older] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/6350729003495222272)
- 1.0 on 2025-11-28 made conversation, speech recognition and text-to-speech local ("No internet needed") and began removing AI-generated art: "AI as a game mechanic can improve the experience, but it cannot replace real artists". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1817483467040523)
- Version 2.0 on 2026-10-18 rebuilt the AI layer: "Replies that used to take several seconds now start in about one", characters "no longer invent people, places or evidence", and "we gave them their personality back". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1846651706688271)
- Owners 20,000 to 50,000, median playtime 245 minutes. [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/2240920)
- Criticism: "The AI NPC would tell me one thing and then in the very next sentence, it would tell me something completely different and contradictory." [user review, 2023-07-17, 227 helpful, older]. Praise: "You should buy this game if: You don't care about winning and just wanna mess around with the AI. You should not buy this game if: You are expecting a smooth experience and want to actually solve the mystery." [user review, 2023-09-24, older] — [Steam reviews](https://steamcommunity.com/app/2240920/reviews/)

**Whispers from the Star (Anuttacon)**

- The player guides a stranded astronaut by open conversation: "real-time AI conversations... voice-controlled, open-ended dialogue". [official] — [Steam store](https://store.steampowered.com/app/3730100)
- Launched 2025-08-14 at $7.99 after a 20% launch discount, with text, voice or video input, and 92% of 202 reviews positive on day one; the article calls Anuttacon "the studio behind the game founded by miHoYo's Cai Haoyu". [secondary: Notebookcheck, 2025-08-15] — [Notebookcheck](https://www.notebookcheck.net/Steam-launch-New-interactive-fiction-game-debuts-to-Very-Positive-reviews-may-divide-gamers-over-heavy-AI-integration.1087821.0.html)
- Estimated 34.04K copies and $272.1K gross as of 2026-12-11, "medium confidence". [third-party estimate: Raijin] — [Raijin](https://raijin.gg/app/3730100/Whispers_from_the_Star/sales-revenue)
- Conflict on peak concurrent players: 964 on 2025-08-15 [search summary of SteamDB] — [SteamDB](https://steamdb.info/app/3730100/graphs); Raijin shows an all-time peak of 208 — [Raijin](https://raijin.gg/app/3730100/Whispers_from_the_Star/sales-revenue).
- Conflict on status: Huxiu says the game was "strategically terminated in July 2026" and cites estimates of 34K to 100K copies and $273K to $405K [secondary] — [Huxiu](https://www.huxiu.com/article/4894996.html). The developer's own post of 2026-02-14 says the game "will remain available and open to both current and future players" while the team builds "AnuNeko: a sentient, cat-shaped AI" [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1824644522842700). It was on sale at $9.99 on 2026-12-11 [Steam data] — [Steam store](https://store.steampowered.com/app/3730100).
- iOS version launched 2025-11-22. [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1816849002017011)
- Top-voted review is negative and about privacy: "a really grotesque data collection scheme wrapped in the disguise of a cute girl you can talk to" [user review, 2025-08-15, 1,927 helpful]. On length: "Having beat the game in just under two hours... plays more like an AI chat bot than any kind of game" [user review, 2025-08-16, 193 helpful]. Praise: "almost like a visual novel, except you're interacting with the characters in a more natural way than the typical 'pick 3 options'" [user review, 2025-08-15, 244 helpful]. — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)

**AI Dungeon and Voyage (Latitude)**

- First version May 2019; AI Dungeon 2 in December 2019 drew 100,000 players and 500,000 play-throughs in a week; 1.5 million players by June 2020; $3.3M seed in February 2021 (all older). — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- April 2021: a content filter plus human review of flagged private stories caused a user revolt and review bombing (older). — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- June 2022: advertisements replaced the "energy" system; the Steam version was retired on 2024-03-12 (older). — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- "Heroes" was renamed Voyage in October 2025, entered expanded beta in April 2026 and opened to everyone on web, iOS and Android on 2026-08-26. — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- The Voyage test from 2026-04-21 had 160K AI-generated characters and planned tiers of $15, $30 and $50 a month. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)
- About 40.1K monthly active users on iOS and under $10K a month [third-party estimate: AppGoblin, search summary] — [AppGoblin](https://appgoblin.info/apps/1491268416)
- A 2026 academic survey classes AI Dungeon as an "AI-boundary" artifact, because it lacks goals and rules. — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)

**Infinite Craft (Neal Agarwal)**

- Free browser game released 2024-01-31; iOS in late April 2024; Android on 2024-05-21. A language model invents the result of combining two words, and results are stored so the same pair gives the same result for every player; the first player to make an item gets a "First Discovery" label (older). — [Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft)
- "over 300 million recipes are created each day" (Agarwal, reported March 2024, older). — [Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft)
- Nearly 1,000 items per second on 2024-02-02 (older). — [Know Your Meme](https://knowyourmeme.com/memes/sites/infinite-craft)

**Death by AI (Playroom and Little Umbrella; Discord Activity)**

- Almost 7 million users within weeks; over 70% of sessions had more than three friends; a peak of 1.2 billion text tokens and 35 million voice characters a day; "Day 7 engagement stayed above 30% for many weeks"; thousands of subscribers in the first month. [official platform case study, undated] — [Discord](https://discord.com/build-case-studies/playroom)
- 700,000 daily users by day three, 10 million players in month one, and 20 million players and 3 million hours of gameplay three months after launch; the team moved off GPT-3.5, GPT-4 and ElevenLabs to become profitable; the game was "funny in English but not funny in Chinese or Russian". [vendor case study: Inworld, dated 08.01.2025] — [Inworld](https://inworld.ai/blog/how-inworld-helped-the-ai-game-death-by-ai-with-20-million-players-reach-profitability)

**Status (Wishroll; mobile)**

- A simulated social network where every other account is an AI character. 6,000 beta users grew to 500,000 daily actives within a month of public launch; over 1 million registered users, mostly girls aged 13 to 18; about 1 hour 36 minutes a day; Discord of almost 200,000; team of six; players buy "energy" to keep playing. [secondary reporting the CEO, 2025-04-01] — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month/)
- Started on Claude 3.5 Sonnet, which the CEO called "an amazing model but very expensive to use at scale", then cut costs "10x" with a different provider. [secondary reporting the CEO, 2025-04-01] — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month/). There is no win condition, only followers and "aura" points. [CEO interview, 2025-05-06] — [AI Gamechangers](https://aigamechangers.substack.com/p/thats-the-beauty-of-the-llm-infinite)
- "over 3 million users worldwide" (undated), team of 9, and a listed TechCrunch story of 2026-05-19 titled "Forget the feed: Status AI raises $17M to turn social media into interactive entertainment". [official company profile] — [Y Combinator](https://www.ycombinator.com/companies/status)
- A May 2025 analysis says daily users then dropped and retention "faltered", without figures (paywalled). — [Consumer App Lab](https://consumerapplab.substack.com/p/what-is-status-a-game-disguised-as)

**Other standalone titles**

- Uncover the Smoking Gun: "Solve the case by conversing with a suspect robot using GPT to gather evidence". [official] — [Steam store](https://store.steampowered.com/app/2492290). Median playtime 392 minutes [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/2492290)
- AI Roguelite: "World's first RPG in which all entities are AI-generated and all game mechanics are AI-directed". [official] — [Steam store](https://store.steampowered.com/app/1889620). Owners 100,000 to 200,000 [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/1889620)
- Doki Doki AI Interrogation: "A short interrogation game taking full advantage of ChatGPT!" [official] — [Steam store](https://store.steampowered.com/app/2844700). Owners 100,000 to 200,000 and median playtime 29 minutes [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/2844700)
- Retail Mage: "Say and do (almost) anything in this creative job-sim party game". [official] — [Steam store](https://store.steampowered.com/app/3224380). The survey codes it, like Infinite Craft, as "semantic adjudication". — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)
- 1001 Nights: the player tells stories by typing to steer the King's words into weapons; only the demo is out. [official] — [Steam store](https://store.steampowered.com/app/2542850)
- Dead Meat: "A murder mystery interrogation game - where you can ask the suspects literally ANYTHING!... using voice or keyboard"; Steam lists 2027. [official] — [Steam store](https://store.steampowered.com/app/2628740). NVIDIA describes it as running a fine-tuned 8-billion-parameter model on the player's device (January 2025, older). — [NVIDIA](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-autonomous-ai-companions-pubg-naraka-bladepoint/)
- Hidden Door (web): play is free across the catalogue ("Enjoy unlimited play across the whole catalog, free"), with a paid Creator tier whose price is not shown. [official, read 2026-12-11] — [Hidden Door pricing](https://www.hiddendoor.co/pricing). It licenses fiction worlds (Dracula, The Land of Oz, The Call of Cthulhu, Pride & Prejudice, Sherlock Holmes, The Crow) and says every story turn is checked against "the world's canon and rules before a player sees it". [official] — [Hidden Door](https://www.hiddendoor.co/)
- Friends & Fables (web and mobile): "Join over 100,000+ players and world builders" (undated); an AI game master that "narrates, adjudicates rules" for D&D 5e-based play with up to 6 players. [official] — [fables.gg](https://fables.gg/). Free tier of 25 turns a day; paid tiers at $19.95, $29.95 and $39.95 a month. [official, read 2026-12-11] — [fables.gg pricing](https://fables.gg/pricing)
- The Portopia tech preview is a natural-language parser demo from April 2023 (older), not generated dialogue: "a demonstration of Natural Language Processing (NLP)". [official] — [Steam store](https://store.steampowered.com/app/2280000)

#### Large-studio experiments

| Title | Developer / publisher | Steam release | US price | Reviews, all purchasers [Steam data] | In game at pull |
|---|---|---|---|---|---|
| [Where Winds Meet](https://store.steampowered.com/app/3564740) | Everstone Studio / NetEase Games | Nov 14, 2025 | free | 118,820, 86.4% (Very Positive); last 30 days 2,070 up, 269 down | 9,578 |
| [inZOI](https://store.steampowered.com/app/2456740) | inZOI Studio / KRAFTON | Mar 27, 2025 (still on 0.x versions) | $39.99 | 34,273, 77.8% (Mostly Positive); last 30 days 460 up, 81 down | 3,687 |
| [MIMESIS](https://store.steampowered.com/app/2827200) | ReLU Games / KRAFTON | Oct 27, 2025 | $9.99 | 11,126, 84.6% (Very Positive); last 30 days 186 up, 15 down | 404 |

- **Where Winds Meet** had "ten million pre-registrations" and "hundreds of thousands of players" on Steam at launch; the article said the AI chat with NPCs was not mentioned on the Steam store page. [secondary: PCGamesN, updated 2025-11-15] — [PCGamesN](https://www.pcgamesn.com/where-winds-meet/reception-ai-chatbots). By 2026-12-11 the store page's AI disclosure does describe it (quoted above).
- Players found that they could "end a quest just by rephrasing everything the NPC said back as a question" (the "Metal Gear method"), and erotic role-play posts were removed; the writer would not trade "thoughtful, well-written characters for this junk". [press, 2025-12-03] — [Kotaku](https://kotaku.com/where-winds-meet-ai-npc-llm-chatgpt-steam-2000650074)
- **inZOI** drew "over 87,000 players" at the same time on launch day, lost 85% of them in two weeks and fell below The Sims 3 six weeks after launch, per SteamDB. [secondary: TheGamer via OpenCritic, 2025-06-10] — [OpenCritic](https://opencritic.com/news/17698/there-are-currently-more-players-playing-a-16-year-old-sims-game-than-inzoi-with-the-game-dropping-98-percent-of-its-players-in-under-three-months)
- inZOI sold over one million copies in its first week, and Krafton argues sales per update matter more than concurrent players. [search summary; article body not retrievable] — [PC Gamer](https://www.pcgamer.com/games/life-sim/would-be-sims-competitor-inzois-publisher-says-steam-concurrents-arent-as-important-as-sales-which-is-only-technically-correct). SteamSpy's owner bracket is 1 to 2 million [third-party estimate: SteamSpy] — [SteamSpy](https://steamspy.com/app/2456740)
- inZOI's "Smart Zoi" uses a small on-device language model to choose among the game's existing actions (January 2025, older). — [NVIDIA](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-autonomous-ai-companions-pubg-naraka-bladepoint/). Patch v0.12.0 on 2026-12-02 added typed commands: "When Smart Zoi is enabled, Zois can be commanded to do certain tasks by entering the desired task in natural language". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1851095567567535)
- **MIMESIS** sold over one million copies. [official, 2025-12-19] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1819386365093302). Its store page describes "Monsters that copy your friends' voices and behavior" and carries no AI-content disclosure, so nothing there indicates a language model at run time. [official] — [Steam store](https://store.steampowered.com/app/2827200). It belongs here as the best-selling game built on an "AI imitates the players" mechanic, not as a confirmed LLM game.
- **Fortnite AI Darth Vader (Epic, May 2025)**: a boss character players could talk to. "Epic used Google's Gemini 2.0 model to generate the wording of Vader's responses" and ElevenLabs for the voice; players set about "tricking the AI into swearing and saying slurs", and SAG-AFTRA filed an unfair labor complaint. [press, 2025-05-20] — [Futurism](https://futurism.com/fortnite-ai-darth-vader-controversy). Epic issued a hotfix. [search summary; page not read] — [eWeek](https://www.eweek.com/news/fortnite-ai-darth-vader-sag-aftra-complaint/)
- Epic later unveiled "Conversations", an Experimental feature letting island creators add AI NPCs. [press, updated 2026-04-20] — [Wccftech](https://wccftech.com/sag-aftra-files-unfair-labor-practice-charge-over-ai-darth-vader-in-fortnite/)
- **PUBG Ally (Krafton)**: a voice-controlled AI squadmate. A PC-café test had 1,046 paid participants and 38,956 sessions over 28 days, followed by a two-week live beta with a survey across 141 countries. Net recommendation was +25.1 points; players rated it out of 5 at 2.58 for combat skill and 2.99 for command following; 50.0% saw it as a tool, 31.5% a companion, 18.5% a teammate. [official technical report, September 2026] — [Krafton AI, arXiv 2609.29837](https://arxiv.org/abs/2609.29837)
- The trade write-up of the same report is headlined "Built a teammate, got a chat partner". [press, 2026-09-29] — [Inven Global](https://www.invenglobal.com/articles/26592/built-a-teammate-got-a-chat-partner-kraftons-first-scorecard-for-pubg-ally)
- **Ubisoft Teammates (2025-11-21)**: a playable research project with a voice assistant and two AI squadmates, tested by "a few hundred players"; "They can improvise, but we still set the rules and direct the story and characters." [official] — [Ubisoft](https://news.ubisoft.com/en-us/article/3mWlITIuWuu0MoVuR6o8ps/ubisoft-reveals-teammates--an-ai-experiment-to-change-the-game)
- **Ubisoft NEO NPC (2024-03-19, older)**: "only a prototype"; "its answers veered towards flirtatious and seductive, so we had to reprogram it". [official] — [Ubisoft](https://news.ubisoft.com/en-us/article/5qXdxhshJBXoanFZApdG3L/how-ubisofts-new-generative-ai-prototype-changes-the-narrative-for-npcs)
- **NVIDIA ACE titles announced January 2025 (older)**: PUBG Ally, inZOI Smart Zoi, NARAKA: BLADEPOINT MOBILE PC VERSION (local AI teammate), MIR5 (learning bosses), Dead Meat, GoodAI's AI People and the ZooPunk demo. — [NVIDIA](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-autonomous-ai-companions-pubg-naraka-bladepoint/)
- **Inworld** no longer presents itself as an NPC engine. In December 2026 its site says it is "the backbone for real-time voice experiences at scale"; its game case studies are Status, Death by AI and Latitude's Voyage, and Ubisoft, Xbox, Niantic and Disney appear only as logos. [official, read 2026-12-11] — [Inworld customers](https://inworld.ai/customers)
- **China, 2026** [all secondary: Huxiu reprint, 2026-10-01] — [Huxiu](https://www.huxiu.com/article/4894996.html):
  - Historical Simulator: Chongzhen (青干工作室, Steam, May 2026) sold over 30K in its first month at 48 RMB plus paid token top-ups, drew mass refunds, went free about six weeks after launch, and sits at 54% positive from over 3,000 reviews. — [Huxiu](https://www.huxiu.com/article/4894996.html)
  - miHoYo's "BSide: Olivia Lin" entered free Steam early access on 2026-07-13, peaked at 7,289 concurrent players, announced closure on 2026-08-11 and shut its servers on 2026-08-31. — [Huxiu](https://www.huxiu.com/article/4894996.html)
  - "Popular Kids" (Peter Newing) launched in late June 2026 and was delisted in September after its AI services stopped. — [Huxiu](https://www.huxiu.com/article/4894996.html)
  - ByteDance's 不问凡尘 entered early access on 2026-09-24 at 19.9 RMB, peaked at 7,206 concurrent and held 88% positive. — [Huxiu](https://www.huxiu.com/article/4894996.html)
  - Gamercury's 神探夏洛克：暗夜追踪者 (2026-08-21) had 429 reviews, Very Positive, about 80% female players and sessions over two hours. — [Huxiu](https://www.huxiu.com/article/4894996.html)
  - The AI teammate in 和平精英 reached 110 million cumulative users and 17.7 million peak daily users. — [Huxiu](https://www.huxiu.com/article/4894996.html)

#### Shape of the field

- A 2026 academic survey screened 98 candidates down to 53 AI-native games and prototypes: narrative adventure 24 (45.3%), role-playing 8, puzzle 7, simulation 4, party 3, sandbox 2, relationship 2, hybrid 2, and strategy or management 1 (1.9%, Historical Simulator: Chongzhen). By mechanic: "epistemic interaction" (questioning characters to uncover information) 17 (32.1%), generative narrative or AI game master 14, social influence 11, "semantic adjudication" (the model rules on what a free-form action means) 6, multi-agent simulation 4, generative construction 1. It codes Suck Up! as social influence. Most are early access or prototypes. — [Xu et al., arXiv 2607.00527, July 2026](https://arxiv.org/abs/2607.00527)

### Inferences

- Paid, standalone LLM-native games have so far topped out near 100,000 copies. Everything that reached millions was free at the door or was a mainstream game with a chat feature attached.
- Review scores do not track the amount of AI. The best-reviewed titles (Uncover the Smoking Gun at 96%, AI2U at 88%, Astrobuilder at 88%) wrap conversation in puzzles, levels or a management system. The pure "talk to the NPC" games sit at Mixed (Suck Up!, Vaudeville, Pick Me Pick Me).
- The closest relatives of a startup-founder simulation on Steam are a startup-investing game with one review (ZeroOne Terminal), two ruler simulations with Mixed reviews (Chongzhen, 吾皇万岁) and one well-reviewed management game that uses a language model for NPC behaviour (Astrobuilder). The idea is lightly tested and unproven, not validated.
- Several 2026 launches run entirely on the player's machine (Vaudeville, AI Society, the AI2U prototype add-on). Local inference has become a normal option for small studios.
- Steam now shows buyers which outside AI service a game connects to (OpenAI, Gemini, Claude, OpenRouter in the pages read). A Steam release of a cloud-backed game would carry that line next to a disclosure the developer writes.
- The better-reviewed titles tend to say plainly that art and authored story are human-made and that the model handles live responses (AI2U, Retail Mage, 1001 Nights).

### Gaps

- No official sales figures for Suck Up!, Whispers from the Star, Vaudeville, Uncover the Smoking Gun, AI Roguelite, Retail Mage, Doki Doki AI Interrogation or any 2026 Steam launch other than AI2U.
- No usage numbers for Fortnite's AI Vader or for Epic's "Conversations" feature.
- I could not find these on Steam by English name, so their figures rest on Huxiu alone: Historical Simulator: Chongzhen, Popular Kids, 不问凡尘, the Sherlock title. GoodAI's AI People and Aivilization were also not found on Steam.
- No business-model statement found for Infinite Craft, and no player count for Hidden Door.
- The survey's other 2026 entries (Dev_Null's Tower, One Way Mirror: AI, Prison Queen, Reversal Detective, RolemIAster, Simulation Simulator, ZeroPrompt) were not checked individually.

## 2. Retention and novelty: how long players keep playing, and which titles held an audience

### Takeaway

Games built on conversation alone are one-to-four-hour novelties whose audiences thin out within months. The titles that held players had something besides the chat: an endless generative role-playing sandbox (AI Roguelite, Saga & Seeker, DREAMIO), authored cases or levels with a content cadence (Uncover the Smoking Gun, AI2U), or a daily social loop (Status, Character.AI).

### Cited Findings

#### Reviewer playtime [my computation over all public Steam reviews, pulled 2026-12-11]

Hours; "at review" is playtime when the review was written, "lifetime" is playtime on 2026-12-11. Source for every row: the game's public reviews, for example [AI2U reviews](https://steamcommunity.com/app/2880730/reviews/).

| Title | Reviews | Median at review | Median lifetime | 25th / 75th / 90th percentile lifetime | Under 2h | 10h or more | 20h or more |
|---|---|---|---|---|---|---|---|
| AI Roguelite | 657 | 10.9 | 34.2 | 10.8 / 132.6 / 479.8 | 10.7% | 76.0% | 62.6% |
| DREAMIO | 203 | 7.1 | 17.5 | 5.2 / 74.2 / 312.6 | n/p | 64.5% | 46.3% |
| AI2U | 3,103 | 7.3 | 13.1 | 5.9 / 26.6 / 54.2 | 9.5% | 59.5% | 34.3% |
| Saga & Seeker | 184 | 6.0 | 12.6 | 3.1 / 105.8 / 508.4 | 20.1% | 54.3% | 42.9% |
| Uncover the Smoking Gun | 469 | 8.5 | 9.8 | 7.2 / 13.7 / 20.3 | n/p (1.5% under 1h) | 48.6% | 10.2% |
| AI Dungeon (Steam) | 796 | 3.1 | 7.3 | 1.1 / 46.6 / 190.7 | n/p (23.7% under 1h) | 45.1% | 35.7% |
| Whispers from the Star | 1,697 | 4.2 | 7.0 | 2.7 / 13.4 / 30.1 | 20.4% | 35.4% | 16.4% |
| Millennium Whisper | 94 | 3.8 | 6.6 | n/p | n/p | n/p | n/p |
| Magi Scapes | 210 | 3.8 | 6.0 | 1.7 / 26.5 / 57.5 | 28.1% | 41.9% | 30.0% |
| Astrobuilder | 365 | 4.5 | 5.7 | 3.8 / 11.1 / 31.2 | 8.5% | 27.7% | 16.7% |
| Vaudeville | 343 | 2.7 | 4.2 | 1.4 / 8.6 / 20.0 | 32.4% | 21.6% | 10.2% |
| Suck Up! | 311 | 2.3 | 3.9 | 1.2 / 8.6 / 15.7 | 33.8% | 19.6% | 6.4% |
| 吾皇万岁 | 464 | 2.7 | 3.3 | 2.2 / 7.7 / 22.7 | 18.1% | 22.4% | 11.9% |
| 1001 Nights Demo | 135 | 1.2 | 1.9 | 0.9 / 3.1 / 4.4 | 52.6% | 3.7% | 1.5% |
| Pick Me Pick Me | 540 | 1.1 | 1.6 | 0.8 / 3.4 / 6.3 | 58.9% | 5.0% | 2.8% |
| Retail Mage | 58 | 1.0 | 1.5 | 0.8 / 2.5 / 3.3 | 63.8% | 0% | n/p |
| Doki Doki AI Interrogation | 518 | 1.0 | 1.3 | 0.8 / 2.0 / 3.7 | 73.9% | n/p | n/p |
| Portopia tech preview | 479 | 0.5 | 0.8 | n/p | n/p (57.0% under 1h) | n/p | n/p |

- Benchmark for the table: across 166,745 English reviews of games carrying Steam's AI disclosure, median playtime at review was about 150 minutes, against about 370 minutes for games tagged as procedurally generated (the paper's table gives 148 and 370; its text gives 156 and 376). — [Bazzaz and Cooper, arXiv 2608.11539, August 2026](https://arxiv.org/abs/2608.11539)
- Steam refunds are available "within two weeks of purchase and with less than two hours of playtime", so the "under 2h" column is also the share of reviewers still inside the refund limit by playtime. [official] — [Steam refunds](https://store.steampowered.com/steam_refunds/)

#### Review flow over time [my computation from review timestamps, pulled 2026-12-11]

| Title | Share of all reviews written in the first 30 days | Busiest month | Reviews since 2026-09-15 | In game at pull |
|---|---|---|---|---|
| AI2U | 12.9% | Aug 2026 (392, the 1.0 release); Nov 2026 still 359 | 832 | 171 |
| AI Roguelite | 0.6% | Sep 2022 (33); 5 to 25 a month ever since | 36 | 45 |
| Suck Up! (Steam only) | 20.3% | Oct 2025 (63) | 44 | 3 |
| Uncover the Smoking Gun | 29.0% | Jul 2024 (79) | 21 | n/p |
| Whispers from the Star | 58.3% | Aug 2025 (932) | 20 | 1 |
| Vaudeville | 26.5% | Jul 2023 (93) | 6 | 0 |
| Doki Doki AI Interrogation | 45.8% | May 2024 (135) | 4 | n/p |

Source for the table: each game's public reviews, for example [Whispers from the Star reviews](https://steamcommunity.com/app/3730100/reviews/).

#### Other retention evidence

- Death by AI: "Day 7 engagement stayed above 30% for many weeks". [official platform case study] — [Discord](https://discord.com/build-case-studies/playroom). The vendor's totals of 20 million players and 3 million hours work out to about 9 minutes per player [my calculation] — [Inworld](https://inworld.ai/blog/how-inworld-helped-the-ai-game-death-by-ai-with-20-million-players-reach-profitability)
- Status: about 1 hour 36 minutes per user per day in March 2025. [secondary reporting the CEO] — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month/). A later analysis says daily users dropped and retention "faltered", with no figures. — [Consumer App Lab](https://consumerapplab.substack.com/p/what-is-status-a-game-disguised-as)
- Character.AI: about 12 million monthly active users spending about 120 minutes a day, per a sworn declaration in its October 2026 bankruptcy. [official court filing, as summarised by PPC Land, 2026-10-13] — [PPC Land](https://ppc.land/character-ai-loses-8m-a-month-despite-2-5m-in-monthly-ad-sales/)
- Chongzhen: 75% day-one retention and about seven hours average on non-workdays. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)
- Median playtime across all owners, not only reviewers: AI2U 514 minutes, inZOI 506, Uncover the Smoking Gun 392, Whispers from the Star 249, Vaudeville 245, Doki Doki AI Interrogation 29. [third-party estimate: SteamSpy, read 2026-12-11] — [SteamSpy, AI2U page](https://steamspy.com/app/2880730); the other titles are on the same site under their app numbers. SteamSpy's figures are estimates from a sample and its owner bracket for Where Winds Meet (0 to 20,000) is plainly wrong, so treat them as rough.
- inZOI lost 85% of its concurrent players in two weeks. [secondary: TheGamer via OpenCritic, 2025-06-10] — [OpenCritic](https://opencritic.com/news/17698/there-are-currently-more-players-playing-a-16-year-old-sims-game-than-inzoi-with-the-game-dropping-98-percent-of-its-players-in-under-three-months). Its review flow is still healthy: 460 positive and 81 negative in the 30 days to 2026-12-11. [Steam data] — [Steam store](https://store.steampowered.com/app/2456740)
- Whispers from the Star's developer announced a new product six months after launch while keeping the game available. [official, 2026-02-14] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1824644522842700)
- Suck Up! reviewers on replay value: "Great idea but it feels doing the same thing all the time" [user review, 2026-09-23]; "not massively replayable" [user review, 2026-03-29]. — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- Vaudeville had 6 reviews since mid-September 2026 and no players in game at the pull, about eight weeks after its 2.0 update. [Steam data and my computation] — [Steam store](https://store.steampowered.com/app/2240920)

### Inferences

- Three patterns held players. First, a generative role-playing sandbox with a small but very heavy tail: the top tenth of AI Roguelite, Saga & Seeker and DREAMIO reviewers have 300 to 500 hours. Second, authored content with a cadence: AI2U's levels, endings and three years of updates gave it its biggest review month at 1.0 and 171 concurrent players in December 2026. Third, a daily social habit with no end state (Status, Character.AI).
- Uncover the Smoking Gun shows that a finite, authored game can be the best-received of all: 96% positive, a tight 7-to-14-hour band and almost nobody quitting in the first hour. Its length comes from cases, not from open chat.
- Where the conversation is the whole game, players finish in an evening. Suck Up!, Vaudeville, Doki Doki AI Interrogation, Retail Mage and Pick Me Pick Me all have median lifetimes between 1.3 and 4.2 hours, and a third to three quarters of their reviewers stayed under two hours.
- Saga & Seeker is Mixed at 56.5% yet 43% of its reviewers passed 20 hours. A language-model toy can hold a devoted minority while disappointing the majority.
- A viral launch front-loads the audience: 58% of all Whispers from the Star reviews came in its first 30 days. AI Roguelite, with under 1% in its first 30 days, is the slow, steady opposite.

### Gaps

- No cohort retention (day 1, day 7, day 30) for any paid title; the only such figures are Death by AI's day 7 and Chongzhen's day 1, both from interested parties.
- No retention data for Infinite Craft, Hidden Door, Friends & Fables or AI Dungeon's Voyage.
- Reviewer playtime overstates typical playtime for engaged communities and may understate it where early refunders did not review. SteamSpy medians are estimates from a sample.

## 3. Failure modes, and which design responses worked

### Takeaway

The recurring failures are that the player talks the model into the win, characters forget or contradict themselves, conversation carries no consequence, replies are slow, moderation or privacy changes anger the audience, and inference costs or third-party outages kill the game. The responses with evidence behind them are letting rules or a simulation decide outcomes, mapping the model's output onto a fixed set of actions, running small or local models for speed, and wrapping conversation in authored structure.

### Cited Findings

#### Talking the model into the win

- Where Winds Meet players could "end a quest just by rephrasing everything the NPC said back as a question". [press, 2025-12-03] — [Kotaku](https://kotaku.com/where-winds-meet-ai-npc-llm-chatgpt-steam-2000650074)
- AI2U: "I gained the cat girls complete trust in 5 minutes then simply asked her to give me the door key so I could leave." [user review, 2026-08-13, 238 helpful, positive] — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/)
- Fortnite's AI Vader was tricked into swearing and slurs straight after launch. [press, 2025-05-20] — [Futurism](https://futurism.com/fortnite-ai-darth-vader-controversy)
- In the Vending-Bench business benchmark, "the suppliers are other LLMs who can be jailbroken to give away stuff for free". [official benchmark page] — [Andon Labs](https://andonlabs.com/evals/vending-bench-2)
- CEO-Bench was built to avoid exactly that: outcomes come from mechanistic rules "rather than by using an LLM as an opaque judge", because "an LLM-simulated supplier can reward agent's unrealistic verbal promises". — [CEO-Bench, arXiv 2606.18543, June 2026](https://arxiv.org/abs/2606.18543)
- A review of 42 papers on language-model NPCs found that players in a Vaudeville study "actively jailbroke NPCs and shared working exploits with each other", that persona instructions in the prompt are the usual defence (37 of 42 papers) and are "vulnerable to adversarial input", and that only two papers built guardrails that run during play. — [Mian et al., arXiv 2611.05427, November 2026](https://arxiv.org/abs/2611.05427)
- In miHoYo's April 2026 test of 星布谷地, a player contaminated an AI NPC's memory. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)

#### Forgetting, contradiction and invention

- The same review ranks hallucination and factual inconsistency as the second most-cited open problem (26 of 42 papers) and long-term memory consistency in 19: characters "routinely contradict themselves within a session and fail to carry narrative state across sessions", and "no solution achieves sustained cross-session coherence". — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)
- Vaudeville: characters "will sometimes make up nonexistent places or names of people... completely uncooperative, or they're only capable of cyclical conversations". [user review, 2023-07-23, older] — [Steam reviews](https://steamcommunity.com/app/2240920/reviews/)
- Whispers from the Star "will repeatedly ask for confirmation for decisions you've already provided". [user review, 2025-10-19, 263 helpful] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- inZOI lists as a known issue "Smart Zoi repeatedly having the same thoughts and behaviors". [official, 2026-11-06] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1848664643345143)
- Chongzhen had out-of-character bugs such as a dismissed official reappearing. [press, 2026-06-07] — [TMTPost](https://www.tmtpost.com/8017837.html)
- Memory or consistency words appear in 24.7% of Millennium Whisper's English reviews, 14.5% of Whispers from the Star's and 13.3% of Vaudeville's. [my computation] — [Steam reviews](https://steamcommunity.com/app/3156240/reviews/)
- The original Generative Agents study reported the same: agents failed to retrieve memories, embellished what they knew, and 1.3% of answers about other agents were hallucinated (2023, older). — [Park et al., arXiv 2304.03442](https://arxiv.org/abs/2304.03442)

#### Agreeable characters and conversation without consequence

- Generative Agents found that instruction-tuned models made agents "overly cooperative": one character "rarely said no" and absorbed everyone else's interests (2023, older). — [Park et al., arXiv 2304.03442](https://arxiv.org/abs/2304.03442)
- Suck Up! after 1.0: "you can't actually fail a conversation anymore". [user review, 2025-10-02] — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- Whispers from the Star: "there are only two actual decisions you can make that affect the final outcome... closer to an AI companion simulator with no real gameplay". [user review, 2025-10-09, 113 helpful, 30.8 hours played] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- AI Roguelite: "The problem with this game is the AI wants to play a different game than me" [user review, 2026-08-12]; "lack of any player agency... endless loop" [user review, 2026-06-30]. — [Steam reviews](https://steamcommunity.com/app/1889620/reviews/)
- PUBG Ally's top complaints were that it says "okay" without acting and talks during late-game fights. — [Krafton AI, arXiv 2609.29837](https://arxiv.org/abs/2609.29837)
- Vaudeville's developers had to restore personality after tightening prompts against invention: "we gave them their personality back: more opinions, more mood". [official, 2026-10-18] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1846651706688271)
- Where Winds Meet's chat NPCs have an "oddly specific yet hollow tone". [press, 2025-11-15] — [PCGamesN](https://www.pcgamesn.com/where-winds-meet/reception-ai-chatbots)

#### Latency

- Reported reply times in the research literature run from 2.6 to 15 seconds, and the review calls latency "the biggest practical hurdle". — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)
- PUBG Ally: one spoken exchange took about 1.6 seconds on the player's machine against 3.4 seconds through the cloud. In a blind test players preferred the weaker on-device model 69.5% to 18.8% (n=154); when latency was matched, they preferred the cloud model 52.4% to 31.1%. — [Krafton AI, arXiv 2609.29837](https://arxiv.org/abs/2609.29837)
- Latency or server words appear in 25.8% of Millennium Whisper's English reviews, 14.2% of Whispers from the Star's and 17.7% of Suck Up!'s negative ones. [my computation] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)

#### Moderation, regulation and privacy

- AI Dungeon's April 2021 filter and human review of private stories set off a revolt (older). — [Wikipedia](https://en.wikipedia.org/wiki/AI_Dungeon)
- AI2U removed explicit content and was punished in reviews; censorship or filter words appear in 17.4% of its negative English reviews. [user review, 2026-01-24, and my computation] — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/)
- Whispers from the Star "Updated safety measures to address content that may pose risks to user safety, as required by regional regulatory standards". [official, 2025-12-24] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1819386365105735). A player answered: "Several months after release they made a patch update censoring sensitive topics." [user review, 2025-12-24, 141 helpful, 44.5 hours played] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- Whispers from the Star players also objected to being questioned: "The game constantly asks you questions about your real life... It feels like being profiled." [user review, 2025-11-12, 217 helpful] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- Character.AI restricted under-18s from open-ended chat from October 2025 and faces multistate legal actions. — [PPC Land, 2026-10-13](https://ppc.land/character-ai-loses-8m-a-month-despite-2-5m-in-monthly-ad-sales/)
- Talkie was disabled in the UK and Australia in November 2026 after child-safety reports. — [Wikipedia, MiniMax](https://en.wikipedia.org/wiki/MiniMax_%28company%29)
- China introduced rules on human-like AI services from mid-July 2026. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)
- "LLMs can say almost anything, which makes it impossible for studios to guarantee a content rating." — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)

#### Cost and dependence on someone else's servers

- Character.AI filed for Chapter 11 on 2026-10-12 with about 12 million monthly users: revenue was about $5.3M a month in August 2026 against compute of about $56.1M for January to August 2026 and a net burn of about $8.2M a month. [official court filing, as summarised] — [PPC Land](https://ppc.land/character-ai-loses-8m-a-month-despite-2-5m-in-monthly-ad-sales/)
- PUBG Ally's median model cost per match: $5.14 to $7.10 with Claude Opus 4.8, $0.02 to $0.06 with Gemma 4 31B, and $0 on the player's device. — [Krafton AI, arXiv 2609.29837](https://arxiv.org/abs/2609.29837)
- Chongzhen's "buyout plus Token" pricing was disliked and drew mass refunds until the game went free. [press and secondary] — [TMTPost](https://www.tmtpost.com/8017837.html); [Huxiu](https://www.huxiu.com/article/4894996.html)
- Suck Up!'s characters stopped answering in March 2026: "The issue was due to a AI integration that broke with our provider that we didn't catch in time". [official, 2026-03-26] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1827626365771463). A buyer: "when i talk to someone it tells me the servers are down". [user review, 2026-03-21] — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- AI2U: "once the devs shut down the servers and support, this game will cease to function" [user review, 2026-03-20, 149 helpful]; players were patching in a local model themselves [user review, 2026-11-16]. — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/)
- Steam removed AI2U briefly in November 2026 over a false report that it let players enter their own API keys; the developer relays that "the platform doesn't support 'bring your own key' integration at this time". [official developer statement, 2026-11-13; Valve's own policy text not read] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1849192144188547). This sits awkwardly with the report that Chongzhen added a custom API option in June 2026. — [TMTPost](https://www.tmtpost.com/8017837.html)
- Simulating 25 agents for two game days cost "thousands of dollars in token credits" (2023, older). — [Park et al., arXiv 2304.03442](https://arxiv.org/abs/2304.03442)
- Cost or monetisation words appear in 29.3% of AI Dungeon's negative English reviews, 19.3% of AI Roguelite's and 14.5% of Vaudeville's. [my computation] — [Steam reviews](https://steamcommunity.com/app/1519310/reviews/)
- The survey of 30 Chinese products concludes that revenue curves are flat while cost rises with every interaction. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)

#### Players not wanting to type

- A randomised experiment (N=130, 65 per group) compared free-text language-model NPCs with preset dialogue options in the same prototype. Free text raised cognitive load (b = 0.785, p < .001) and did not improve overall experience (p = .195); it raised perceived autonomy but lowered usability and trust. — [Hsu et al., arXiv 2604.10107, April 2026](https://arxiv.org/abs/2604.10107)
- In the same study players named the advantages of free-text NPCs as "high degree of freedom" (90 of 130) and "strong immersion" (31), and the drawbacks as "time-consuming and laborious" (33), "lack of guidance" (21) and "poor stability/controllability" (19). The authors recommend a hybrid of "traditional preset options with natural language input" plus prompts and guidance. — [Hsu et al., arXiv 2604.10107](https://arxiv.org/abs/2604.10107)
- That study's limits: a university prototype, one session, students aged 18 to 30, one small model (GPT-4.1-mini), and free text and generated replies changed together. — [Hsu et al., arXiv 2604.10107](https://arxiv.org/abs/2604.10107)
- Square Enix's 2023 typed-command Portopia demo sits at 16.1% positive; typing-friction words appear in 14.1% of its English reviews (older). [Steam data and my computation] — [Steam store](https://store.steampowered.com/app/2280000)
- Voice is now a common alternative: in Suck Up! "Players interact with AI characters using their voice". — [Steam store](https://store.steampowered.com/app/2726370). Whispers from the Star takes text, voice or video. — [Notebookcheck](https://www.notebookcheck.net/Steam-launch-New-interactive-fiction-game-debuts-to-Very-Positive-reviews-may-divide-gamers-over-heavy-AI-integration.1087821.0.html). Dead Meat takes "voice or keyboard". — [Steam store](https://store.steampowered.com/app/2628740). Death by AI peaked at 35 million voice characters a day. — [Discord](https://discord.com/build-case-studies/playroom)

#### Design responses with evidence

- **Rules or a simulation decide; the model reads and words.** The 2026 survey concludes that "the central design problem is organizing semantic openness into stable gameplay", that playability depends on "mechanical invariants: goals, rules, state, feedback, pacing, and player agency", and proposes generate-then-verify pipelines. — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)
- CEO-Bench, Hidden Door, Friends & Fables and Ubisoft all describe the same split: mechanistic rules instead of a model as judge — [CEO-Bench](https://arxiv.org/abs/2606.18543); every turn checked against canon and rules — [Hidden Door](https://www.hiddendoor.co/); a game master that "adjudicates rules" on D&D 5e — [fables.gg](https://fables.gg/); "we still set the rules" — [Ubisoft](https://news.ubisoft.com/en-us/article/3mWlITIuWuu0MoVuR6o8ps/ubisoft-reveals-teammates--an-ai-experiment-to-change-the-game).
- **Map the model's output onto a fixed action list.** inZOI's small model chooses among existing game actions. — [NVIDIA](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-autonomous-ai-companions-pubg-naraka-bladepoint/). A live multiplayer social game matched model output to 378 authored behaviours and fell back to a safe default below a confidence threshold. Matching was right 87% of the time for speech acts but only 63% for physical gestures, with unsafe misses such as "take a photo with them" matching an explicit action. — [Guo et al., arXiv 2604.04703, 2026](https://arxiv.org/abs/2604.04703)
- **Structured output is standard.** 33 of 42 research systems use structured or JSON output. — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427). Death by AI used a JSON response type. — [Discord](https://discord.com/build-case-studies/playroom)
- **Store results so they repeat.** Infinite Craft saves each generated combination, so the same pair gives every player the same answer. — [Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft)
- **A fast control layer under a slow language layer.** PUBG Ally lets a slower language agent steer a fast control layer and distilled a 31-billion-parameter teacher to a 2-billion on-device model. — [Krafton AI, arXiv 2609.29837](https://arxiv.org/abs/2609.29837)
- **Go local to remove cost and shutdown risk.** Vaudeville's local rebuild "keeps the game alive forever". [official] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1817483467040523). The known price: a 3-billion-parameter local model "proved insufficient for distinct NPC personality". — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)
- **Small specialised models.** Hidden Door says "our tuned 1.7B model beat a 120B general model" on its narrative tasks. [vendor claim] — [Hidden Door](https://www.hiddendoor.co/). Status cut costs "10x" by moving off a frontier model. — [AI Gamechangers](https://aigamechangers.substack.com/p/thats-the-beauty-of-the-llm-infinite)
- **Wrap conversation in authored structure.** AI2U: "This is a proper use of an LLM. The devs fed it the plot they wanted, framed the structure of the world, and let it ride." [user review, 2026-01-15] — [Steam reviews](https://steamcommunity.com/app/2880730/reviews/). Whispers from the Star: "like a Sierra game come alive... the AI (subtly) redirects you back to the game path". [user review, 43 helpful] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- **Keep people, motives and art human-authored, and use the model for responsiveness.** Retail Mage's developers "did not use AI generation for any of our art assets, nor for the NPC customer motivations, personalities, or quests". [official] — [Steam store](https://store.steampowered.com/app/3224380). 1001 Nights adapts "hand-written story frameworks by paid writers" with hand-made art. [official] — [Steam store](https://store.steampowered.com/app/2542850). AI2U states that none of its art is AI-generated. [official] — [Steam store](https://store.steampowered.com/app/2880730)
- **Cap usage with a budget.** Status sells "energy"; Friends & Fables gives 25 free turns a day. — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month/); [fables.gg pricing](https://fables.gg/pricing). Players resent this when it is added later: AI Dungeon was "bullied into making their free game free again". [user review, 2022-12-14, older] — [Steam reviews](https://steamcommunity.com/app/1519310/reviews/)
- **Unsolved for free-form NPCs: exact replay.** "A game cannot trivially save and restore runtime-generated LLM-based NPC dialogue", and standard testing "does not work on outputs that are different every time". — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)

### Inferences

- A design where rules decide every outcome and the model only reads and words is the direction the survey, the benchmark authors, Ubisoft, Krafton and Hidden Door have all converged on. The public failures of 2025 (the Where Winds Meet quest skip, jailbroken benchmark suppliers, Fortnite's Vader) are what happens without it.
- Rules-decided outcomes also sidestep the replay and testing problems, because the outcome is reproducible even when the wording is not.
- That split removes "I talked my way past the game" but creates its own risk, visible in reviews: the conversation can feel bolted on ("a chatbot grafted ontop of the game") or weightless ("only two actual decisions"). Each message needs a visible effect on game state, and characters need to refuse.
- The control-versus-character trade is real. Vaudeville's anti-invention prompts flattened its cast and personality had to be added back. Scripted fallbacks and tight validation will need the same tuning.
- Latency beat model quality in the one blind test available. A game framed as correspondence, where a reply naturally arrives later, hides latency better than a face-to-face conversation does.
- Per-token charges on top of a purchase price, and filters introduced after launch, were punished hard. Usage caps that exist from day one were tolerated.
- Steam's reported refusal of player-supplied API keys closes one way of handing inference cost to players on that store.
- The typing experiment suggests free text should be optional help, not a blank box: offer starting points and guidance, and let players write freely where they want expression.

### Gaps

- No controlled study of typing friction in a commercial game or over more than one session.
- No measurement of how often rules-decided designs still let players steer the "reading" step, for instance by wording a message so the model labels it more favourably than it deserves.
- Valve's own written policy on player-supplied API keys was not read; the statement comes through one developer.
- Krafton's second paper on safety in the deployed PUBG teammate (arXiv 2612.17122, 2026-12-10) was not read.

## 4. Which LLM games went viral on video, and what made them watchable

### Takeaway

The evidence here is thin because video platforms could not be queried. What exists says the viral titles were short, comedic, and built around a creator visibly breaking or charming an AI character, and that this attention did not turn into lasting play.

### Cited Findings

- Vaudeville's developer: "Seeing some of the biggest content creators in the world play it took us completely by surprise." [official, 2025-11-28] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1817483467040523)
- Creators or videos are mentioned in 8.2% of Vaudeville's reviews (28 of 343; "Charlie", the streamer penguinz0, in 7 and Markiplier in 2), 4.7% of Whispers from the Star's (80 of 1,695), 4.5% of Suck Up!'s (14 of 310; CaseOh in 4) and 2.9% of AI2U's (91 of 3,092). [my computation] — [Steam reviews](https://steamcommunity.com/app/2240920/reviews/)
- Suck Up!: "it used to be everywhere because of the humour and content you could get out of the game" [user review, 2026-01-11]; "i bought this expecting something good after i saw caseoh's video on it, only for it to not even work" [user review, 2026-03-21]. — [Steam reviews](https://steamcommunity.com/app/2726370/reviews/)
- AI2U: related videos near 500 million global views. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html). Its developer thanks players who "made videos, mods, fan art, guides, wikis, memes". [official, 2026-08-12] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1840944183774818)
- Whispers from the Star's developers "advertise it as a dating sim, even highlighting content creators who try to seduce the protagonist". [user review, 2025-10-09] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/). A typical shared moment: "Spent 30 mins trying to convince Stella I was talking to her through a microwave". [user review, 78 helpful] — [Steam reviews](https://steamcommunity.com/app/3730100/reviews/)
- Vaudeville's most helpful positive review is a clip in prose: "Haven't solved a single murder, but I've absolutely handcuffed a guy to a radiator". [user review, 2023-07-17, 295 helpful, older] — [Steam reviews](https://steamcommunity.com/app/2240920/reviews/)
- Death by AI seeded influencers on a web version before the Discord launch, and over 70% of sessions had more than three friends. [official platform case study] — [Discord](https://discord.com/build-case-studies/playroom)
- Infinite Craft was popular on Twitch and YouTube at release, and marks a player's "First Discovery" (older). — [Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft)
- Status grew through TikTok: the article attributes over 100,000 downloads during its beta to TikTok attention. [secondary, 2025-04-01] — [PocketGamer.biz](https://www.pocketgamer.biz/how-status-created-a-million-user-ai-social-simulation-in-a-month/). Invite-code scarcity was the other driver. — [Consumer App Lab](https://consumerapplab.substack.com/p/what-is-status-a-game-disguised-as)
- Where Winds Meet's chat NPCs spread through player clips; one headline quotes a player: "I made him think that my character was pregnant with his child". [press headline; body not retrievable] — [PC Gamer](https://www.pcgamer.com/games/rpg/wuxia-mmo-where-winds-meet-is-full-of-ai-chatbot-npcs-and-people-are-doing-all-the-standard-obscene-stuff-to-them-i-made-him-think-that-my-character-was-pregnant-with-his-child/)
- Fortnite's Vader spread as clips of the character swearing. [press, 2025-05-20] — [Futurism](https://futurism.com/fortnite-ai-darth-vader-controversy)

### Inferences

- The watchable ingredients, as far as this evidence goes: the creator's own wit is the content; the AI's reaction is unscripted and so surprising; there is a simple visible stake (the door opens or it does not, you survive or you die); rounds are short; and voice input keeps a streamer talking instead of typing.
- Much of the watchability came from breaking the character. A game whose outcomes cannot be talked around gives up that particular clip, so its shareable moments have to come from stakes and from characters' reactions to bold or absurd moves.
- Virality and retention separated. Suck Up! and Vaudeville had famous creators and now show 3 and 0 players in game; Death by AI averaged about 9 minutes per player.
- Free, instant-access formats (a browser page, a Discord Activity, a mobile app with invite codes) are where the fastest spread happened.

### Gaps

- No YouTube, Twitch or TikTok view counts for any title: the search budget ran out, and a video-analytics tool available in this session was not used because each call spends the owner's paid credits. Every virality claim above is therefore indirect.
- The 500 million views figure for AI2U has one secondary source.
- No data on how views converted to sales for any title.

## 5. Demand signal from adjacent products: AI character and role-play apps

### Takeaway

Demand for talking to fictional characters is large and proven, at hundreds of millions of downloads and roughly $330M of mobile spending in the first half of 2026. The economics are not proven: Character.AI went bankrupt with about 12 million monthly users spending two hours a day, because cloud inference cost more than it earned.

### Cited Findings

- Character.AI, from a sworn first-day declaration in In re Character Technologies, Inc. (case 26-11603, Delaware): "approximately 12 million active monthly users" at about 120 minutes a day; advertising rose from about $0.5M a month (July 2025) to $2.5M (August 2026) and subscriptions from $0.6M a month (January 2024) to $2.8M (August 2026); revenue was about $7.4M in fiscal 2024 and $23.6M in fiscal 2025; compute was about $56.1M for January to August 2026; net burn about $8.2M a month with about $57M cash. Filed 2026-10-12, with a Disney stalking-horse bid of $20M cash plus an intellectual-property licence. [official court filing, as summarised, 2026-10-13] — [PPC Land](https://ppc.land/character-ai-loses-8m-a-month-despite-2-5m-in-monthly-ad-sales/)
- Compute had been $13.8M a month in the second half of 2024 and $10M a month in 2025. — [PYMNTS, 2026-10-19](https://www.pymnts.com/news/artificial-intelligence/2026/character-ai-bankruptcy-exposes-the-high-cost-of-ai-companionship/)
- Character.AI had 20 million monthly users by October 2024 (older) and struck a $2.7B licensing deal with Google in August 2024 (older). — [TechCrunch, 2026-10-13](https://techcrunch.com/2026/10/13/just-5-years-in-interactive-chatbot-platform-character-ai-files-for-bankruptcy/)
- A sworn statement of 2026-11-09 put January to September 2026 revenue at $41.9M before store fees. Sacra's page now lists the company as "To be acquired by Smirks and Pangs Acquisition LLC", announced December 2026, with no price or terms. Sacra's own earlier estimate ($30M annualised in July 2025) was above the sworn 2025 figure. [third-party: Sacra, read 2026-12-11] — [Sacra](https://sacra.com/c/character-ai/)
- Derived from the filing: about $0.44 of revenue and about $0.58 of compute per monthly user per month in 2026. [my calculation: $5.3M and $56.1M / 8 months, over 12 million users] — [PPC Land](https://ppc.land/character-ai-loses-8m-a-month-despite-2-5m-in-monthly-ad-sales/)
- AI companion apps on mobile: 337 revenue-generating apps, 220 million downloads and $221M lifetime spending to July 2025; $82M in the first half of 2025; $1.18 revenue per download; the top 10% of apps take 89% of revenue. [third-party estimate: Appfigures, via TechCrunch, 2025-08-12] — [TechCrunch](https://techcrunch.com/2025/08/12/ai-companion-apps-on-track-to-pull-in-120m-in-2025)
- First half of 2026: $162.8M for romantic or adult companion apps and $164.8M for general companions, about $328M together [my sum]; 214 romantic or adult apps had 165.3M downloads and $427.3M lifetime; top earners included Zeta at $33M and Tipsy Chat at $15.2M; web-only platforms are excluded. [third-party estimate: Appfigures, via Decrypt, 2026-07-13] — [Decrypt](https://decrypt.co/373395/how-your-boyfriend-spending-ai-girlfriends)
- Companion apps made $150M in mobile revenue in the first quarter of 2026, over 12 times the first quarter of 2023. [third-party estimate: Sensor Tower, via PYMNTS] — [PYMNTS](https://www.pymnts.com/news/artificial-intelligence/2026/character-ai-bankruptcy-exposes-the-high-cost-of-ai-companionship/)
- Companion in-app revenue rose about 30% quarter on quarter in the first quarter of 2026; PolyBuzz and Chai were the top two by revenue and Zeta third. [third-party estimate: Sensor Tower, via Digital Today, 2026-04-08] — [Digital Today](https://www.digitaltoday.co.kr/en/view/46285/ai-companion-app-revenue-up-30-percent-zeta-tops-growth-ranking)
- a16z's March 2026 list of the top 100 consumer AI products includes Candy.ai, Character.ai, CrushOn, Janitor AI, Ourdream.ai, PolyBuzz, SeaArt and SpicyChat on web, and Character.ai and PolyBuzz on mobile. — [a16z, 2026-03-09](https://a16z.com/100-gen-ai-apps-6/)
- Chai has about 6 million monthly users and Replika about 2 million (undated). [third-party: Sacra] — [Sacra](https://sacra.com/c/character-ai/)
- Talkie's parent MiniMax listed in Hong Kong on 2026-01-09 with 2025 revenue of US$79.0M; Talkie had about 11 million monthly users in mid-2024 (older). — [Wikipedia, MiniMax](https://en.wikipedia.org/wiki/MiniMax_%28company%29)
- Game-shaped character products draw money and users: Status reports "over 3 million users worldwide" and a $17M raise reported on 2026-05-19. [official company profile] — [Y Combinator](https://www.ycombinator.com/companies/status)

### Inferences

- People will spend an hour or two a day with fictional characters, and pay. The question for a game is cost per session, not interest.
- Open-ended chat has no natural cap on tokens per user. A game with a fixed number of messages a day and rules doing the deciding has a ceiling on inference per player that these apps lack.
- The money in this market skews romantic and adult, and the users skew young. Both bring the moderation and regulatory exposure that hit Character.AI and Talkie. A business-correspondence fiction is a different audience and should not assume this demand transfers.
- Revenue is concentrated in a few apps (top 10% take 89%), as on Steam.

### Gaps

- No usage or revenue figures found for Janitor AI, and only an undated third-party user count for Chai.
- The outcome of Character.AI's court-supervised sale was not verified against the docket; the acquirer name comes from Sacra alone.
- No figures connect companion-app users to buying or playing games.

## 6. Simulated worlds with LLM agents, and business-running benchmarks

### Takeaway

Agent-society research did reach consumers, in inZOI's Smart Zoi and several small 2025 and 2026 games, but none is a breakout. Business-running simulations have multiplied as AI benchmarks in 2026 and none has become a consumer game; the one startup-themed LLM game on Steam has a single review.

### Cited Findings

- **Generative Agents (Stanford and Google, April 2023, older)**: 25 agents in a Sims-like town over two game days. News of a party spread from 1 agent to 13 (52%) and five of twelve invited agents attended. The run cost "thousands of dollars in token credits". Agents were over-polite and over-cooperative, and the authors warned of "prompt hacking" and "memory hacking". — [Park et al., arXiv 2304.03442](https://arxiv.org/abs/2304.03442)
- **AI Town (a16z)** is "A MIT-licensed, deployable starter kit", not a game, with 10.9k stars and 1.3k forks. [read 2026-12-11] — [GitHub](https://github.com/a16z-infra/ai-town)
- **Project Sid (Altera, October 2024, older)**: 10 to over 1,000 agents in Minecraft developing roles, tax votes and a spreading religion; a technical report, not a product. — [Altera, arXiv 2411.00114](https://arxiv.org/abs/2411.00114)
- **AIvilization (HKUST and Bauhinia AI)**: launched publicly in late August 2025 with "tens of thousands of players" and 26,434 characters with logs; a resource economy with an automated market, where humans steer agents with daily prompts, commands and chat. — [arXiv 2602.10429](https://arxiv.org/abs/2602.10429); [aivilization.ai](https://aivilization.ai)
- **Consumer games in this mould on Steam** [Steam data, 2026-12-11]: AI Society (30 reviews, 60.0% positive) — [Steam store](https://store.steampowered.com/app/4468180); Astrobuilder (371 reviews, 88.1%, reviewer median lifetime 5.7 hours) — [Steam store](https://store.steampowered.com/app/3105960); Magi Scapes (210 reviews, 68.1%) — [Steam store](https://store.steampowered.com/app/2990190); inZOI with Smart Zoi (34,273 reviews, 77.8%) — [Steam store](https://store.steampowered.com/app/2456740).
- inZOI players miss features that expose the agents' reasoning, the "inner thoughts and the daily summary". [official, 2026-10-30] — [Steam announcement](https://steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/1847920302238609)
- **Player-owned characters in a live multiplayer game**: a deployed social game gives each player an autonomous character on a 40-second decision cycle, steered by "whisper" hints and held to 378 authored behaviours. Its authors report that with broad freedom, characters would "fixate on narrow premises" or produce actions "impossible in the current game world", and play collapsed into micromanagement or behaviour that "no longer felt gameable". — [Guo et al., arXiv 2604.04703, 2026](https://arxiv.org/abs/2604.04703)
- Multi-agent simulation is the core mechanic in 4 of 53 surveyed AI-native games (7.5%). — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)
- More research systems continue to appear, for example GARP, generative agents on local hardware (November 2026). — [arXiv 2611.11064](https://arxiv.org/abs/2611.11064)
- **Vending-Bench 2 (Andon Labs)**: an AI agent runs a vending business for a simulated year from $500, using 3,000 to 6,000 messages and 60 to 100 million output tokens per run; the best model scored $16,843.41 against about $63k for a good strategy. The page mentions no version for human players. [official, read 2026-12-11] — [Andon Labs](https://andonlabs.com/evals/vending-bench-2). Original paper February 2025. — [arXiv 2502.15840](https://arxiv.org/abs/2502.15840)
- **CEO-Bench (Princeton, June 2026)**: an AI agent runs a subscription-software startup for 500 days from $1M, with 34 tools, a 19-table database and 26 customer groups. The best model run reached $12.63M, a simple rule-based baseline $15.76M, and the estimated upper bound is $2.2B. Fundraising, compliance and security are left out, and the best run cost up to $348 in API fees. — [CEO-Bench, arXiv 2606.18543](https://arxiv.org/abs/2606.18543)
- At least ten more business-running benchmarks appeared in 2026 (CoffeeBench, MerchantBench, Business Arena, FM-Bench, E-Commerce Bench, CEO Arena, EnterpriseBench, KiranaBench, AutoVend, OutfitterBench); none presents itself as a game for people. — for example [CoffeeBench, arXiv 2606.16613](https://arxiv.org/abs/2606.16613) and [CEO Arena, arXiv 2609.34821](https://arxiv.org/abs/2609.34821)
- The nearest commercial games: ZeroOne Terminal, in which "Players interview AI-generated startup founders through free-form text dialogue" before investing, has 1 review ten months after release at $4.99. [official description and Steam data] — [Steam store](https://store.steampowered.com/app/4249890). Strategy or management accounts for 1 of the survey's 53 games. — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)

### Inferences

- Watching agents live their lives is a weak game by itself. The titles that reviewed well gave the player a job inside the society (Astrobuilder's trading and governing), and inZOI's players asked for more visibility into what agents think.
- CEO-Bench is the strongest outside validation of a rules-decided business simulation: a research group chose mechanistic rules precisely because a language-model judge rewarded empty promises. It also leaves out fundraising, which is the planned game's subject.
- A simple scripted policy still beats frontier models at running the simulated company. That suggests a well-built business simulation is hard enough to hold interest, and that "can you beat the AI at this?" is an available hook.
- Nobody has shown consumer demand for a playable business simulation driven by language models. The space is open, and unproven.

### Gaps

- No revenue or retention data for AIvilization, and no sign of whether it is still operating at scale.
- None of the ten other 2026 business benchmarks was read beyond its listing, so "none is a consumer game" rests on titles and abstracts.
- I found no human baseline or human-playable build for CEO-Bench or Vending-Bench in the pages read.
- GoodAI's AI People and miHoYo's 星布谷地 could not be checked directly.

## 7. What investors and analysts say about where AI-native games are heading

### Takeaway

The published view in 2026 is cautious: AI's proven value in games is cost and prototyping, big studios see runtime characters as a risk, players read "AI" as low effort, and Steam is flooding with AI-assisted releases that mostly earn nothing. The opening analysts leave is for small teams with a distinctive mechanic that needs the model, and the research community names rules-governed design and under-served genres as the way in.

### Cited Findings

- Konvoy's 2026 review says AI's largest effect is "cost savings and prototyping"; that for big studios "introducing a black box AI and slapping on guardrails was a non-starter"; that AI NPCs are "not worth the risk, especially in an ecosystem where fans are hostile to AI blips"; that "AAA games are still a long way off"; and that independents can take bold risks with a unique implementation. — [Konvoy, 2026-01-09](https://www.konvoy.vc/newsletters/the-state-of-ai-games)
- Konvoy earlier: "Tools are accelerants, not replacements for creativity" (November 2024, older). — [Konvoy](https://www.konvoy.vc/newsletters/ai-wont-save-mediocre-games)
- a16z's founding thesis for the category (July 2023, older) predicted "new categories of AI-first games that entertain, engage, and retain players", listed generative agents, personalisation, AI storytelling, dynamic worlds and copilots, and already warned that models "would be cost prohibitive to run in the cloud at the 24/7, global scale" and that good AI storytellers need "lots of human rule-setting". — [a16z, Jonathan Lai, 2023-07-19](https://a16z.com/the-neverending-game-how-ai-will-create-a-new-category-of-games/)
- The twelve most recent posts on a16z's speedrun newsletter (August to December 2026) contain nothing on AI-native games. [my reading of the archive, 2026-12-11] — [speedrun archive](https://speedrun.substack.com/archive)
- GameDiscoverCo: Steam Next Fest demos with AI disclosures rose from 750 (21.2%) in February 2026 to 1,163 (26.5%) in June and 2,517 (34.4%) in October; about 70% of disclosures concern art and 17% in-game text or dialogue; "The vast majority of these games won't be troubling the charts". — [GameDiscoverCo, 2026-10-30](https://newsletter.gamediscover.co/p/the-hidden-ai-signifier-in-next-fest)
- GameDiscoverCo: 5,565 new Steam games in November 2026, 2.6 times November 2025; one AI-coded tycoon game sold about 2,700 copies in 14 days; hidden AI polish "will lead to player distrust". — [GameDiscoverCo, 2026-12-08](https://newsletter.gamediscover.co/p/ai-usage-and-steam-games-this-is)
- "83% of the games released on Steam last month failed to break 10 concurrent players", citing Alinea Analytics. — [AI and Games, Tommy Thompson, 2026-12-10](https://www.aiandgames.com/p/whats-coming-to-ai-and-games-in-2027)
- AI-labelled games were 30.8% of new Steam releases in the first half of 2026, with median revenue of about $300, and 28% of them had no reviews. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)
- Across 508,192 English Steam reviews, games disclosing generative AI are recommended 68.4% of the time against 86.3% for procedurally generated games. Players read AI content as "low developer investment", and the authors conclude that adoption works when AI is used "for what players need, not for what makes development cheaper". Disclosed-AI games were 5.6% of 2024 releases and 10.3% of 2025 releases, and Steam narrowed its disclosure rule in January 2026 to content that ships with the game. — [Bazzaz and Cooper, arXiv 2608.11539](https://arxiv.org/abs/2608.11539)
- Conflict in the counts: Konvoy, citing BCG, has 21% of new Steam games disclosing AI in the third quarter of 2025 — [Konvoy](https://www.konvoy.vc/newsletters/the-state-of-ai-games) — against 10.3% of all 2025 releases in the Northeastern study — [arXiv 2608.11539](https://arxiv.org/abs/2608.11539). The samples and periods differ.
- The mapping study names six barriers to commercial adoption (latency, quality assurance, cost at player scale, multiplayer synchronisation, content-rating compliance, localisation) and says adoption "hinges on" cheaper and faster local models under 2 billion parameters, legal clarity and a shared benchmark. — [Mian et al., arXiv 2611.05427](https://arxiv.org/abs/2611.05427)
- The AI-native games survey sets out its roadmap around rules-governed design, and its own corpus shows where little has been tried: strategy or management 1 of 53, semantic adjudication 6 of 53, generative construction 1 of 53. — [Xu et al., arXiv 2607.00527](https://arxiv.org/abs/2607.00527)
- The survey of 30 Chinese products concludes that revenue per player is flat while cost rises with every interaction. [secondary: Huxiu] — [Huxiu](https://www.huxiu.com/article/4894996.html)
- Capital still reaches game-shaped character products: Status's $17M raise was reported on 2026-05-19. — [Y Combinator](https://www.ycombinator.com/companies/status)

### Inferences

- The unserved opportunity that these sources leave open has four parts: a systems-driven game where language is how you act but rules are what you play against; a genre almost nobody has tried with this technology (strategy and management); an architecture whose inference cost per player is bounded; and distribution through free, instant web access, which is where the large audiences were.
- "AI" is a liability as a label and an asset as a mechanic. The safest position is one where the model does something the game needs that nothing else could do, and where art and authored writing are visibly human.
- A flooded Steam with a third of demos carrying AI labels means an AI-native game cannot rely on novelty for discovery in 2027.
- Venture attention in late 2026 appears to have moved toward tools, companions and voice. That reads as a gap in conviction, not as evidence against the category.

### Gaps

- Matthew Ball's "The State of Video Gaming in 2026" (2026-02-16) exists at [matthewball.co](https://matthewball.co/all/presentation-the-state-of-video-gaming-in-2026) but its content could not be retrieved.
- Naavik's analysis was blocked by bot verification, and no 2025 or 2026 a16z Games essay on AI-native games was found.
- The 2027 predictions in the AI and Games newsletter are behind a paywall.
- No Game Developers Conference talks or post-mortems were retrieved.

## Decision-relevant takeaways

- **Paid conversation games have a low ceiling so far.** The best official figure is AI2U's 100,000 copies (October 2026), and its producer reportedly says revenue did not cover costs. The million-player audiences came from free web, Discord and mobile entry points.
- **Chat alone is a one-evening novelty.** Median reviewer playtime is 3.9 hours for Suck Up!, 4.2 for Vaudeville and 1.3 for Doki Doki AI Interrogation. What held players had systems or authored content: Uncover the Smoking Gun (9.8 hours, 96% positive), AI2U (13.1 hours), AI Roguelite (34.2 hours).
- **Keep the split where rules decide and the model only reads and words.** The 2026 survey, CEO-Bench, Hidden Door, Ubisoft and Krafton all converge on it, and the best-known failures of 2025 happened where a model was allowed to judge.
- **Make every message matter and let characters say no.** The complaints that remain in rules-led games are a chatbot "grafted" onto the game, "only two decisions" that count, and conversations that can no longer be failed.
- **Do not open on a blank text box.** A 130-person experiment found free text raised mental effort without raising enjoyment and lowered trust; players asked for guidance and a mix of options and free writing.
- **Bound inference cost per player and never depend on one hosted provider.** Character.AI went bankrupt at 12 million users, Chongzhen was refunded over token charges, Suck Up! went dark when a provider integration broke, and Steam reportedly does not allow player-supplied API keys. A scripted fallback and a small-model path are worth keeping.
- **Speed beats model quality.** PUBG Ally players preferred a weaker, faster on-device model 69.5% to 18.8% until latency was equalised. An inbox, where replies arrive later by design, hides latency well.
- **Viral moments came from breaking the AI, and did not convert to retention.** A game that cannot be talked around needs its shareable moments to come from stakes and from characters' reactions.
- **The business-simulation space is open and unproven.** Strategy or management is 1 of 53 surveyed AI-native games; business simulations exist as a dozen AI benchmarks with no consumer version; the one startup-themed LLM game on Steam has one review.
- **Treat "AI" as a mechanic to justify, not a label to advertise.** Games disclosing generative AI are recommended 68.4% of the time against 86.3% for procedurally generated ones, and privacy and after-launch filtering drew the most-upvoted negative reviews.

## Could not verify

- Official sales for Suck Up! (including its 2023 to 2025 website sales), Whispers from the Star, Vaudeville, Uncover the Smoking Gun and AI Roguelite. All sales figures for these are third-party estimates or absent.
- Any YouTube, Twitch or TikTok view counts, including the 500 million views reported for AI2U. The web-search budget ran out and the available video-analytics tool was not used because it spends paid credits.
- inZOI's one million first-week sales and Krafton's comments on concurrent players, which I saw only in a search summary; and the 98% player drop, which is in an article headline but not its readable text.
- Whether Whispers from the Star was "terminated" in July 2026 (Huxiu) or simply left available while the team moved on (the developer), and which peak-player figure is right (964 or 208).
- The figures for Chongzhen, BSide: Olivia Lin, Popular Kids, 不问凡尘, the Sherlock title, 和平精英 and AI2U's revenue, which rest on one Chinese secondary source and could not be checked on Steam or against company statements.
- The outcome and terms of Character.AI's bankruptcy sale, and the identity of "Smirks and Pangs Acquisition LLC", which appears only on Sacra's page.
- Usage and revenue for Janitor AI and Chai, and whether Status's later retention recovered.
- Usage of Fortnite's AI Vader and of Epic's "Conversations" feature.
- Whether MIMESIS runs a language model during play (its store page has no AI disclosure, which suggests not), and whether the Steam app "Bside: Desktop Mate" by BIIBIT is the game studied in the bounded-autonomy paper.
- Valve's own policy text on player-supplied API keys.
- The content of Matthew Ball's 2026 deck, Naavik's coverage, any 2025 or 2026 a16z Games thesis, the paywalled parts of the AI and Games and 404 Media articles, and any conference post-mortems.
- Launch dates and business models for Death by AI and Infinite Craft beyond what the cited pages state.
