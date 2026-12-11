# AI policy, player attitudes and inference economics for a game that calls a language model during play

State at 11 December 2026. How to read these notes:

- Every page was read on 2026-12-11 unless another date is given. Prices are US dollars per million tokens (MTok) unless stated.
- **[official]** means the organisation's own page. **[third party]** names the estimator. **[summary only]** means the figure came from a search-result summary and the page itself could not be opened.
- Quotes were pulled through a fetch tool that summarises pages, so check the wording against the page before reusing it in public. The quotes from the European Commission guidelines in section 3 were read directly from the PDF text.
- The session's web-search allowance ran out after the first rounds. Later evidence comes from direct fetches of known pages, so several questions stayed open. They are listed under each section's Gaps and again at the end.
- Nothing here is legal advice. The regulation section says what the texts say and marks my reading of them as inference.

## 1. Platform policy: what stores require of a game with live model-generated text

### Takeaway

Steam, the Microsoft Store (including Xbox-branded stores) and Google Play each have a written rule for content generated while the product runs: disclose it, keep it inside the store's content rules with guardrails, and give players a way to report it. Apple reaches the same game through consent for sending personal data to third-party AI and through its age-rating questions, itch.io through a disclosure tag, and I found no published AI rule for Epic, Nintendo or PlayStation.

### Cited Findings

**Steam (Valve)**

- 10 January 2024, the original rule. Valve split AI content into "Pre-Generated: Any kind of content (art/code/sound/etc) created with the help of AI tools during development" and "Live-Generated: Any kind of content created with the help of AI tools while the game is running". Valve said it would "include much of your disclosure on the Steam store page for your game", added a way for players to "report illegal content inside games that contain Live-Generated AI content" through the Steam overlay, and barred Adult Only Sexual Content made with live-generated AI. [third party, GamingOnLinux quoting Valve's post, January 2024](https://www.gamingonlinux.com/2024/01/valve-announces-new-rules-for-games-with-ai-content-on-steam/)
- Before that, in 2023, Valve allowed games with AI-generated content while warning developers to confirm they held the rights, and in January 2024 required disclosure on the store page together with the methods used to keep the AI from generating illegal content. [third party, Wikipedia "Steam (service)"](https://en.wikipedia.org/wiki/Steam_%28service%29)
- January 2026 rewording (reported 17 January 2026). The form now targets content "consumed by players" (in-game content, store page, community assets, marketing) and says "efficiency gains through the use of these tools is not the focus of this section". A separate check asks whether the game uses AI "to generate content or code during gameplay". Valve added that players can report content they consider inappropriate or infringing, and that "It is the responsibility of you, the developer, to implement guard rails"; failing to do so "will result in your app being pulled from the store". [third party, PCGamesN, 17 January 2026](https://www.pcgamesn.com/steam/new-gen-ai-disclosure-form)
- Current wording of the Content Survey [official, Steamworks documentation](https://partner.steamgames.com/doc/gettingstarted/contentsurvey):
  - The section "is concerned with the use of AI in creating content that ships with your game, and is consumed by players. This includes content such as artwork, sound, narrative, localization, etc."
  - Pre-Generated: "Any kind of content that ships with your game and is consumed by players ... created with the help of AI tools during development."
  - Live-Generated: "Any kind of content created with the help of AI tools while the game is running." It "comes with an additional requirement ... in the Content Survey, you'll need to tell us what kind of guardrails you're putting on your AI ... to ensure it's not generating illegal content."
  - Valve reviews AI output "the same way we evaluate all non-AI content", and the survey answers "will also be used to help customers understand how the content in your product matches with their expectations".
  - "The legal and customer risks are substantial enough that we don't want to ship Live-Generated AI Adult Only Sexual Content ... at this time."
  - On paying for a live AI service with ongoing costs, the FAQ says (fetch-tool paraphrase, not a quote) that the developer must manage players' access and take payment through a Steam-supported method: build the cost into the price, sell microtransactions per interaction, sell a subscription, or sell a one-off DLC that unlocks unlimited use.
- How the disclosure is shown. Store pages carry a section headed "AI Generated Content Disclosure" with the developer's own description. Two live examples: inZOI ("Users can directly generate AI-powered content, including textures, image-based 3D objects, and video-based motion"; its language model is "Used exclusively for text input interpretation and output generation") [official store page](https://store.steampowered.com/app/2456740/inZOI/) and AI Roguelite ("heavily uses AI to live-generate in-game content such as text, images, and sound effects") [official store page](https://store.steampowered.com/app/1889620/AI_Roguelite/).
- Valve's standard share of sales is 30%, falling to 25% above $10 million and 20% above $50 million of a game's revenue (announced 2018). [third party, Wikipedia "Steam (service)"](https://en.wikipedia.org/wiki/Steam_%28service%29)

**Microsoft Store and Xbox-branded stores**

- Policy 11.16 "Live Generative AI Content": products "that contain dynamic content created by generative AI models in response to user inputs must: Disclose the use of live generative AI in the metadata. Note the use of live generative AI in Partner Center during the submission process. Ensure that dynamic content created by generative AI models complies with all applicable Store Policies. Provide a means for users to report inappropriate content to the developer. You must take appropriate actions based on those reported concerns." Version 7.20, published 15 September 2026, effective 22 October 2026. The policies define "Store" to include Xbox-branded stores. [official, Microsoft Store Policies](https://learn.microsoft.com/en-us/windows/apps/publish/store-policies)

**Apple App Store**

- Guideline 5.1.2(i): "You must clearly disclose where personal data will be shared with third parties, including with third-party AI, and obtain explicit permission before doing so." [official, App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/). The third-party AI wording was added on 13 November 2025. [official, Apple developer news](https://developer.apple.com/news/?id=ey6d8onl)
- Guideline 3.1.1 requires in-app purchase for "subscriptions, in-game currencies" and similar, and "Any credits or in-game currencies purchased via in-app purchase may not expire". Guideline 4.7 covers mini apps, mini games and chatbots hosted inside another app, and 4.7.5 requires an age-restriction mechanism for them. Guideline 1.2 applies user-generated-content duties (filtering, reporting, blocking) and names AI content creation apps. [official, App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- Age ratings changed on 24 July 2025, adding 13+, 16+ and 18+ tiers, with new questionnaire answers due by 31 January 2026. Developers are asked to consider how AI assistants and chatbot features affect how often sensitive content appears (fetch-tool paraphrase). [official, Apple developer news, 24 July 2025](https://developer.apple.com/news/?id=ks775ehf)
- The rating definitions have no AI-specific item, but the 18+ "Dating and Relationships" definition covers a "conversational companion that engages the user in sexual or romantic exchanges, whether scripted or generated". [official, App Store Connect help](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions/)

**Google Play**

- The AI-Generated Content policy requires apps that generate content with AI to include "in-app user reporting or flagging features". [official, Play Console help](https://support.google.com/googleplay/android-developer/answer/13985936)
- In scope: "Text-to-text AI chatbot apps, in which the AI generated chatbot interaction is a central feature of the app." Out of scope: "Productivity apps that use AI to improve an existing feature" and apps that "merely host AI-generated content". [official, Play Console help](https://support.google.com/googleplay/android-developer/answer/14094294)

**itch.io**

- "We ask that you accurately tag your project if it contains materials produced by generative AI". Disclosure is strictly enforced for asset, soundtrack, physical game, comic and book pages ("Failure to tag these pages may result in delisting"), and "Projects using self-contained algorithms without external large datasets don't require an AI disclosure." Disclosed projects appear on an "AI Assisted" browse page. The page carries no date. [official, itch.io quality guidelines](https://itch.io/docs/creators/quality-guidelines)

**Epic Games Store**

- I found no generative-AI disclosure rule. The Wikipedia article on the store records none; it does record Epic's 12% share, no share at all on a game's first $1 million of sales from June 2025, and that "Epic does not plan to allow adults-only mature content on the store." [third party, Wikipedia "Epic Games Store"](https://en.wikipedia.org/wiki/Epic_Games_Store)

**Discord Activities**

- "App Monetization applies to Bots and Activities." Subscriptions and one-time purchases (durable and consumable) go through Discord's checkout. [official, Discord developer docs](https://docs.discord.com/developers/monetization/overview)
- To enable monetization an app must be verified and owned by a team whose owner is 18 or older, link to Terms of Service and a Privacy Policy, and agree to the Monetization Terms and the Developer Policy. Payouts run through Stripe after the first $100 and are available only to teams based in the US, EU or UK. [official, Discord developer docs](https://docs.discord.com/developers/monetization/enabling-monetization)

### Inferences

- This game ticks Steam's Live-Generated box, because a model words replies while the game runs. It ticks Pre-Generated too if any shipped reply scripts, character sheets or art were made with an AI tool, because the survey names "narrative" and "artwork" as content. AI coding help appears to fall outside the question since the January 2026 rewording, which is my reading and not Valve's statement.
- The guardrail answer Valve asks for can be stated concretely from the design: the model's reading is a closed set of labels, every rewrite is checked and thrown away if it adds a figure or a commitment, a scripted reply always exists, and no outcome depends on model text.
- One in-game "report this reply" control plus a first-launch notice that replies are AI-worded would cover Microsoft 11.16, Google Play's flagging rule and Steam's reporting expectation at once. Steam's own overlay route exists either way.
- On Apple, a player's email text going to a model provider is "personal data shared with third-party AI" whenever a player types anything identifying. A consent screen before the first send is the safe reading of 5.1.2(i).
- On Steam, ongoing AI cost has to be recovered through Steam payments (price, DLC, subscription or microtransactions). Selling credits on a separate website for the Steam build would cut across that FAQ answer.
- A web page or Claude artifact sits outside all store rules. Only the model provider's usage policies and the law apply to it.

### Gaps

- Valve's own January 2024 post did not render, so its wording comes through GamingOnLinux. Valve's statement of exactly how overlay reporting works was not read.
- Whether Steam accepts bring-your-own-key as the only way to play a live-AI game is not stated on the page.
- Epic, Nintendo and PlayStation: no public AI policy retrieved. I did not look inside the console makers' developer portals, which are open to registered developers only as far as I know. Tim Sweeney's reported opposition to AI labels on stores (late 2025) is my recollection and was not verified in this session.
- Discord's fee percentages and Developer Policy clauses on AI and data (the policy page returned 403).
- Two 2026 Google Play items were seen only as search-result titles and not read: a 15 July 2026 policy update on chat apps and minors, and an August 2026 Android Developers Blog post on generative AI safety.

## 2. Player sentiment toward generative AI in games

### Takeaway

Among core Steam buyers surveyed in mid-2026, about 31% were negative about any AI disclosure and 8% said they would not buy, while roughly half of new Steam releases now carry one. The public blow-ups of 2025-2026 were about undisclosed AI or AI replacing art, voice and text. Evidence on disclosed AI-driven gameplay is thin, because only about 3% of 2026 disclosures concern AI active during play.

### Cited Findings

**Surveys of players**

- GameDiscoverCo [third party], fielded 25 June to 2 July 2026, about 3,800 respondents recruited through giveaways ("a snapshot of a particular type of Steam player"). On buying games with any AI disclosure: 23.4% no problem, 19.6% fine, 25.6% neutral, 23.3% not keen, 8.1% would not buy. 44% read the disclosure in detail and 45% glance at it. Only 17% believe developers disclose all audiovisual AI use. 56% say AI coding helpers should be disclosed too. About 51% of 2,100 free-text answers accept AI for some uses and not others. [GameDiscoverCo newsletter](https://newsletter.gamediscover.co/p/what-do-steam-fans-really-think-about), with the detailed split in [Gamereactor, 8 July 2026](https://www.gamereactor.eu/only-8-of-steam-users-say-they-wouldnt-buy-a-game-if-it-contained-ai-1745073/) and [XDA, 8 July 2026](https://www.xda-developers.com/dislike-ai-content-in-your-games-68-of-steam-users-disagree-with-you-says-survey/)
- Quantic Foundry [third party], 18 December 2025: "85% of respondents [had] a below-neutral attitude towards the use of GenAI in video games", as quoted by [Wikipedia "Artificial intelligence in video games"](https://en.wikipedia.org/wiki/Artificial_intelligence_in_video_games). The original page ([quanticfoundry.com](https://quanticfoundry.com/2025/12/18/gen-ai/)) returned 403. A search summary gave the sample as about 1,799 mostly core gamers, 62% very negative [summary only].
- MIDiA Research [third party], December 2024: "the majority of gamers – even daily players – are neutral about developers using GenAI." Bain & Company [third party], 2026: 14% said they had become "significantly more comfortable" with the industry's AI use and 28% "somewhat more comfortable". Both as reported by [Wikipedia](https://en.wikipedia.org/wiki/Artificial_intelligence_in_video_games), whose page carries a notice that parts may contain machine-written text.
- Circana PlayerPulse [third party], December 2025, US: just over 25% said generative AI would make them less likely to buy, up from about 22% in March 2024 [summary only; the GameSpot article returned 403](https://www.gamespot.com/articles/genai-in-games-most-players-just-dont-care-study-finds/1100-6538972/).
- G2A [third party with a commercial interest], September 2026: about 7% negative among people who knowingly bought an AI-enabled game against about 37% among those who had not [summary only; page returned 503](https://g2a.com/news/features/gaming-entries/gamers-dont-simply-hate-ai-heres-what-players-actually-think-about-ai-in-video-games).

**Developers**

- GDC State of the Game Industry [official organiser page, titled November 2026]: 55% of developers say generative AI is having a negative impact on the industry, 35% mixed, 8% positive (54% negative the year before). 40% use generative AI tools at work, up from 36%. The page reports "large opposition to using generative AI tools for creative or player-facing features". Sample size and dates are not on the page. [gdconf.com](https://gdconf.com/state-of-the-game-industry-november-2026/)

**Share of new Steam releases with an AI disclosure (two third-party trackers)**

| Year | pcgame.com (data to 11 Dec 2026) | gameschart.com (SteamDB data read 1 Dec 2026) |
|---|---|---|
| 2023 | 192 of 12,885 = 1.5% | 187 of 14,004 = 1.3% |
| 2024 | 2,324 of 17,382 = 13.4% | 2,215 of 18,408 = 12.0% |
| 2025 | 4,929 of 20,523 = 24.0% | 4,677 of 21,170 = 22.1% |
| 2026 to date | 14,803 of 33,548 = 44.1% | 12,116 of 29,224 = 41.5% (to 30 Nov) |
| November 2026 alone | 3,367 of 6,067 = 55.5% | 2,790 of 5,280 = 52.8% |

- Sources: [pcgame.com Steam AI statistics](https://www.pcgame.com/steam-ai-statistics) and [gameschart.com](https://gameschart.com/data/steam-ai-disclosure-count/). The two differ by two to three points because of method: pcgame.com also reads store-page text where Valve's flag is missing (since late October 2026), and gameschart.com calls its counts "a floor". The disclosure applies whether AI is in the game or only in marketing.
- pcgame.com [third party] also reports: "3% of 2026 disclosures cite 'AI active during play'"; the average positive-review share is 79% for games with a disclosure against 84% without (games with 50 or more reviews); disclosed games are 44% of 2026 releases but 15% of Steam reviews; the disclosed share falls from 51% among games with under 10 reviews to 15% among games with 1,000 or more. [pcgame.com](https://www.pcgame.com/steam-ai-statistics)

**Controversies, 2025-2026**

- The Alters (released 13 June 2025): players found leftover AI prompts in subtitles and text, undisclosed on Steam. 11 bit studios said "AI-generated assets were used strictly as temporary WIPs". The game had sold over 280,000 copies by 8 July 2025. [third party, Wikipedia "The Alters", citing Eurogamer 29 June 2025 and GamesIndustry.biz](https://en.wikipedia.org/wiki/The_Alters)
- inZOI (early access 28 March 2025, over 1 million copies in its first week): in May 2025 it "received negative user reviews in response to Krafton's announcement" about generative AI. [third party, Wikipedia "Inzoi", citing TheGamer; the page carries a machine-text notice](https://en.wikipedia.org/wiki/Inzoi). On 11 December 2026 its Steam page showed 79% of 14,879 English reviews positive at $39.99. [official store page](https://store.steampowered.com/app/2456740/inZOI/)
- Arc Raiders: a Eurogamer 2/5 review (10 November 2025) criticised AI text-to-speech voices. Embark later said some AI lines were re-recorded with actors (13 March 2026). Sales still reached 4 million by 11 November 2025 and 14 million by February 2026. [third party, Wikipedia "Arc Raiders"](https://en.wikipedia.org/wiki/Arc_Raiders), [Game Developer](https://www.gamedeveloper.com/business/arc-raiders-branded-blockbuster-franchise-after-topping-14-million-sales)
- Clair Obscur: Expedition 33: won two prizes at the Indie Game Awards on 18 December 2025 and lost them two days later because an AI placeholder texture had shipped, under the organisers' "hard stance" on generative AI. [third party, Wikipedia "Clair Obscur: Expedition 33"](https://en.wikipedia.org/wiki/Clair_Obscur:_Expedition_33)
- Crimson Desert: players found AI-looking paintings and signs, undisclosed on Steam. Pearl Abyss apologised on 22 March 2026 ("unintentionally included") and promised an audit. The game sold 2 million in 24 hours and 6 million by June 2026. [third party, Wikipedia "Crimson Desert"](https://en.wikipedia.org/wiki/Crimson_Desert), [PC Gamer](https://www.pcgamer.com/games/rpg/crimson-desert-team-apologizes-after-players-find-ai-art-in-the-game-our-intention-has-always-been-for-any-such-assets-to-be-replaced/)

**Games whose gameplay is live AI**

- AI Roguelite, which generates text, images and sound live, showed 82% of 629 Steam reviews positive at $14.99 on 11 December 2026. [official store page](https://store.steampowered.com/app/1889620/AI_Roguelite/)
- A 2025 pilot study (IEEE Conference on Games, "Open-Ended NPC Dialogue Favors Casual Players") found fully open-ended LLM dialogue "led players to spend significantly more time in dialogue". [third party, as summarised by Wikipedia](https://en.wikipedia.org/wiki/Artificial_intelligence_in_video_games)

### Inferences

- The label alone no longer marks a game out: about half of new releases carry it. The hard-refusal group looks like roughly 8% of core Steam buyers, with a further quarter put off to some degree. Surveys of self-selected core gamers (Quantic Foundry) run much more negative than broader consumer surveys (Circana, MIDiA), so the audience chosen matters more than any single headline number.
- Every controversy above was about AI standing in for human art, voice or writing, usually undisclosed. None was about a disclosed game whose mechanic is the model. That is weak comfort, not proof: disclosures for AI active during play are about 3% of the 2026 total, so there are few cases to learn from. The largest one in these notes, inZOI, sold over a million copies in a week and also drew negative reviews after an AI announcement.
- Sales did not collapse in any of the cases above (Arc Raiders, Crimson Desert, The Alters). The lasting costs were reputational: review dips, an apology cycle, and lost awards.
- For this game the exposed surfaces are the ones players punish: any AI-made art or audio, and the fact that it is built with an AI coding agent (56% of the GameDiscoverCo sample want coding helpers disclosed). A precise disclosure that says the rules decide and the model only reads and words replies fits what the survey respondents say they accept (AI for some uses and not others).
- Awards with a no-AI rule would exclude this game by design. The Indie Game Awards case shows that even a placeholder counts.

### Gaps

- No survey retrieved separates attitudes to AI art and voices from attitudes to AI-driven gameplay or NPC dialogue.
- No study isolates the effect of a disclosure on sales. The tracker's review comparison (79% against 84%) is not adjusted for genre, budget or developer.
- The Indie Game Awards' own rule text could not be read: `www.indiegameawards.gg` is not reachable from this session and has to be allowed in the session's network settings. Rules for IGF, BAFTA and The Game Awards were not retrieved.
- No verified case of review-bombing aimed at a live-LLM game.
- Suck Up!'s review record and sales were not retrieved.

## 3. Regulation: EU AI Act, data protection, companion-chatbot laws and ratings boards

### Takeaway

The EU's transparency duties for AI systems have applied since 2 August 2026, and the Commission's November 2026 guidelines name AI characters in a single-player video game as an example where the "you are talking to an AI" notice is not required, provided that is obvious to every player. US companion-chatbot laws mostly exempt game characters that stay on the game, the ratings-board pages I read have no AI-specific criteria, and the standing duties are a clear disclosure, a processor agreement with the model provider, and care about minors.

### Cited Findings

**EU AI Act, Article 50**

- Article 50(1): providers must design AI systems that interact directly with people so that people are informed they are interacting with an AI system, unless this is obvious to a reasonably well-informed, observant and circumspect person. Article 50(2): providers of systems generating synthetic text, audio, image or video must ensure outputs "are marked in a machine-readable format and detectable as artificially generated or manipulated". Article 50(5): the information must be given "in a clear and distinguishable manner at the latest at the time of the first interaction or exposure". [third-party reproduction of the Act](https://artificialintelligenceact.eu/article/50/)
- Timing: the Act "entered into force on 1 August 2024 and became applicable on 2 August 2026, with some exceptions". The AI Omnibus moved the high-risk rules to December 2027 and August 2028. [official, European Commission, last update 27 November 2026](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai)
- The Commission's guidelines on Article 50, C(2026) 7702 final, dated Brussels 5 November 2026 (51 pages), are linked from [the Commission's library page](https://digital-strategy.ec.europa.eu/en/library/guidelines-transparency-obligations-providers-and-deployers-ai-systems) (entry dated 20 July 2026, updated 5 November 2026) and available as a [PDF](https://ec.europa.eu/newsroom/dae/redirection/document/131215). Read directly, they say:
  - Point 45 lists, among "Examples of obviousness for which the transparency obligation under Article 50(1) AI Act does not apply": "Interactions with AI-enabled Non-Playable Characters (NPCs) in a single-player video game where the nature of the video game makes it clear that no other natural person can participate and interact with the user and the AI nature of the interaction is also obvious for all users (including vulnerable persons)."
  - The same point says the exception "should be interpreted restrictively" and "should be limited to cases where there is almost no doubt left about the nature of the interaction for an average person from the targeted and reasonably foreseeable audience". If the system may be reached by "vulnerable persons (e.g. such as children ...)" for whom it is less obvious, "the exception cannot be relied upon".
  - Point 88: "Real-time content generation that is ephemeral and consumed immediately, without being recorded, stored or disseminated further (e.g. in video games, virtual reality applications), may also be exempted when marking is not technically feasible and the persons exposed to the content are made aware that the content is AI-generated or manipulated (e.g. in-experience disclosure, session-level notifications)."
  - Point 68 puts outside Article 50(2): "Outputs generated in the form of a short sequence of numbers, symbols or letters", structured formats including "JavaScript Object Notation (JSON)", and "Outputs of an AI system intended to be exclusively communicated from machine to machine and processed automatically without any exposure to humans".
  - Marking is required for "paraphrasing or rewriting text that changes style, structure and meaning beyond mere grammatical and minor stylistic correction". Exempt: "Grammar correction and spellchecking, linguistic and minor stylistic polishing that do not change the substance, meaning, style or messaging of text".
  - Point 74: providers "may rely on the marking solution implemented by an upstream model provider or a third party ... Such reliance is without prejudice to the responsibility of the provider of the AI system to demonstrate compliance".
  - Points 10-11: a provider is whoever develops an AI system, or has one developed, and places it on the Union market "under their own name or trademark, whether for payment or free of charge", wherever established. The example given is "a company [that] provides a generative or interactive AI application (e.g. a chatbot, image generator, AI agent) on the Union market under its own name".
  - Points 37-38: recommended notices are "Prominent, plain-language labels or banners" and first-turn statements, scaled to "the available resources of the providers, in particular Small and Medium Sized Enterprises". "Disclosures contained only in terms and conditions, URLs, or documentation" are not enough alone.
  - Point 152: fines "up to EUR 15 000 000 or, if the offender is an undertaking, up to 3% of its total worldwide annual turnover ... whichever is higher"; for SMEs and start-ups "whichever is lower".
  - Point 153: Article 50 applies "as from 2 August 2026" to all in-scope systems. The Omnibus gives generative systems already on the market before that date until 2 December 2026 for marking only; "the disclosure obligation for AI systems directly interacting with natural persons must be ensured as of 2 August 2026".
- The Code of Practice on marking and labelling AI-generated content is voluntary ("Adherence to the code of practice is voluntary"; "The code does not impose obligations beyond the AI Act"). The final code came out of the 10 June 2026 closing plenary and had about 190 signatories by the end of July 2026. [official, European Commission](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content), [Commission FAQ](https://digital-strategy.ec.europa.eu/en/faqs/code-practice-transparency-ai-generated-content)
- Reach: the duties apply "regardless of where the provider is established", but "Mere accessibility from within the EU is not, by itself, the trigger." [third party, Jones Walker law firm, 16 July 2026](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)

**US companion-chatbot laws**

- California SB 243 (signed 13 October 2025, in force 1 January 2026) covers a "companion chatbot": an AI system "with a natural language interface that provides adaptive, human-like responses to user inputs" that is "capable of meeting a user's social needs". It excludes "Chatbots featured in video games limited to game-related interactions." Where it applies: AI disclosure, a break reminder for minors "at least every three hours by default", a published self-harm protocol, and annual reports from 1 July 2027. [third party, Troutman Pepper Locke, 8 January 2026](https://www.troutmanprivacy.com/2026/01/analyzing-the-new-ai-companion-chatbot-laws/)
- New York (in force 5 November 2025) defines an "AI companion" as a system "designed to simulate a sustained human or human-like relationship with a user" that retains information on prior interactions to personalise, asks "unprompted or unsolicited emotion-based questions", and sustains "an ongoing dialogue concerning matters personal to the user". Duties: notice at the start and at least every three hours, and a self-harm protocol. Attorney General penalties run up to $15,000 a day. [same Troutman article](https://www.troutmanprivacy.com/2026/01/analyzing-the-new-ai-companion-chatbot-laws/)
- Twelve states had such laws by 1 September 2026. In effect: New York, California, Hawaii. Taking effect in 2027: Colorado, Connecticut, Georgia, Iowa, Idaho, Nebraska, Oregon, Rhode Island, Washington. Every state except Hawaii exempts bots used for business purposes or narrow functions such as "a limited video game feature". All twelve require clear AI disclosure and self-harm detection and referral. Colorado, Connecticut, Idaho, Iowa and Nebraska use broader wording (any bot that "simulates human conversation and interaction"). Colorado and Georgia require "commercially reasonable" age estimation. Most protect minors by blocking sexual content and banning engagement tricks such as points or rewards. [third party, Tech Policy Press, authors from DLA Piper, 1 September 2026](https://www.techpolicy.press/what-12-state-companion-bot-laws-demand-of-ai-providers/)
- Effective dates and exposure: Oregon SB 1546 from 1 January 2027 with $1,000 per violation; Washington HB 2225 from 1 January 2027 with private suits; Idaho SB 1297 and Nebraska LB 525 from 1 July 2027; Tennessee SB 1580 from 1 July 2026. [third party, Orrick, 29 April 2026](https://www.orrick.com/en/Insights/2026/04/2026-State-Chatbot-Laws-Key-Provisions-and-Regulatory-Trends)

**Data protection when player text goes to a model provider**

- GDPR Article 28: a controller must "use only processors providing sufficient guarantees", and the processing must be governed by "a contract or other legal act". [third-party reproduction of the GDPR](https://gdpr-info.eu/art-28-gdpr/)
- Anthropic's Commercial Terms (effective 17 June 2025): "Anthropic may not train models on Customer Content from Services", and the data processing addendum "is incorporated into these Terms by reference." [official](https://www.anthropic.com/legal/commercial-terms). API inputs and outputs are deleted "within 30 days of receipt or generation", with flagged content kept up to two years. [official, updated 1 July 2026](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)
- Gemini API terms (effective 23 March 2026): "You may use only Paid Services when making API Clients available to users in the European Economic Area", Switzerland or the UK. The API may not be used in a client "directed towards or is likely to be accessed by individuals under the age of 18." On unpaid services "human reviewers may read, annotate, and process your API input and output". [official](https://aistudio.google.com/docs/terms)
- COPPA applies to services directed to children under 13 or with actual knowledge of such users. [official, FTC](https://www.ftc.gov/legal-library/browse/rules/childrens-online-privacy-protection-rule-coppa)

**Ratings boards**

- ESRB: the "Users Interact" notice "Indicates possible exposure to unfiltered/uncensored user-generated content", and interactive elements "do not influence the rating assignment of a product." The guide does not mention generative AI. [official, ESRB ratings guide](https://www.esrb.org/ratings-guide/)
- PEGI: new interactive-risk criteria from June 2026 cover purchases, paid random items, communication features and play-time pressure, and from October 2026 existing digital-only games with paid random items move to PEGI 16. No mention of AI. [official, PEGI news, 6 October 2026](https://pegi.info/news/pegi-updates-age-ratings-existing-games-paid-random-items)
- IARC: ratings come from a developer questionnaire and are assigned by "an automated process which assigns ratings instantly without rating authorities' review of the product prior to its release"; authorities monitor afterwards and "certain rating assignments may require post-release modification". It is free to developers. Neither page mentions AI-generated content. [official, IARC FAQ](https://globalratings.com/faq/), [How IARC works](https://globalratings.com/how-iarc-works/)

### Inferences

- Under points 10-11, whoever ships this game under their own name in the EU is most likely the "provider" of an interactive and generative AI system, even though the model belongs to someone else. Point 74 lets that provider lean on the model vendor's marking but keeps the burden of showing compliance.
- The reading call returns JSON that only code consumes, so by point 68 it is outside the marking duty. The writing call restyles a scripted draft into a character's voice, which looks like "rewriting text that changes style" and so sits inside it. Point 88's real-time exemption fits only loosely, because replies are saved in the thread. The cautious package is an in-game notice plus reliance on the provider's marking.
- The single-player NPC example fits this game well: ten plainly fictional characters and no other humans. The restrictive wording means a one-line first-launch notice is cheap insurance, and it doubles as the disclosure that Steam, Microsoft and the US state laws want.
- The US companion laws are aimed at relationship bots. This game's characters answer business emails and decide nothing by model. The risk grows if a later version adds characters who remember the player personally, ask about feelings, or chat off-topic. Keeping model text bound to game decisions keeps the game inside the "limited to game-related interactions" wording, and the five broader states are worth a legal check before any US launch in 2027.
- Provider terms limit model choice. Free tiers are out for a public game (data use, and Gemini's EEA, UK and Swiss bar). The Gemini API's under-18 clause is a problem for any game that teenagers are likely to play, and a business simulation may be one.
- None of the ratings-board pages I read asks about AI text. The practical duty is that the content declared in the questionnaire stays true, which the output checks and scripted fallback support. IARC's post-release corrections mean a rating can change if generated text turns out worse than declared.

### Gaps

- The Omnibus regulation number and its entry-into-force date were seen only in search snippets (27 July 2026, Regulation (EU) 2026/1744) and not confirmed.
- California SB 243's private right of action (reported as the greater of actual damages or $1,000 per violation) is recalled and was attributed ambiguously in the fetched summary; the statute text returned 403. Later items seen only as snippets: California SB 1119 (toys with companion chatbots), New York S 9051B, and a count of 15 states with 19 chatbot laws by November 2026.
- The 2025 COPPA rule amendments and their compliance dates were not confirmed.
- UK and other non-EU, non-US rules were not researched.
- IARC's list of interactive elements and any internal guidance on AI text were not found.

## 4. How shipped LLM games pay for inference

### Takeaway

Shipped games use five patterns: a subscription with credits, a one-time price with cloud inference bundled, a one-time price with the model on the player's own device, a free web game that caches what the model produced, and bring-your-own endpoint. Valve's own guidance lists price-inclusive, microtransaction, subscription and DLC as the accepted ways to fund live AI on Steam.

### Cited Findings

| Pattern | Game | Price (date read) | Detail | Source |
|---|---|---|---|---|
| Subscription with credits | AI Dungeon | Free $0; Journey $14.99; Legend $29.99; Mythic $49.99; Ultimate $99.99 a month (11 Dec 2026) | Credits per month 0 / 760 / 1,650 / 2,750 / 5,200; context 4k / 8k / 16k / 32k / 64k tokens. Subscribers through Apple or Google get half the credits (subscriptions bought before 10 July 2026 keep theirs) | [official help page](https://help.voyage.io/memberships-benefits) |
| Subscription, free tier capped by turns | Friends & Fables | Free; Starter $19.95; Pro $29.95; Legend $39.95 a month (11 Dec 2026) | Free tier "Up to 25 turns per day"; paid tiers unlimited standard turns plus 100 / 300 / 600 bonus credits | [official pricing page](https://fables.gg/pricing) |
| One-time price, cloud inference bundled, with paid and own-endpoint options | AI Roguelite | $14.99 (11 Dec 2026) | Free default cloud model, an optional monthly subscription for costlier models (price not shown), own endpoints such as OpenRouter or LM Studio, and local models | [official Steam page](https://store.steampowered.com/app/1889620/AI_Roguelite/) |
| One-time price, cloud inference | Suck Up! | Price not shown on its site | Sold on its own site and on Steam, Windows only, requires "Broadband Internet connection" | [official site](https://www.playsuckup.com/) |
| One-time price, on-device model | inZOI | $39.99 (11 Dec 2026) | "Smart Zoi" runs a small language model on the player's GPU; the game's minimum GPU is an RTX 2060 or RX 5600 XT with 6 GB | [official Steam page](https://store.steampowered.com/app/2456740/inZOI/), [NVIDIA, 13 March 2025](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-naraka-bladepoint-inzoi-launch-this-month/) |
| Free web game, generated results cached and shared | Infinite Craft | Free | A model is called only for combinations nobody has made before; results are stored and reused for every player. The New York Times reported "over 300 million recipes are created each day" (March 2024) | [third party, Wikipedia](https://en.wikipedia.org/wiki/Infinite_Craft), citing [The New York Times, 4 March 2024](https://www.nytimes.com/2024/03/04/arts/infinite-craft-ai-video-game.html) |

- inZOI at launch was "governed by an on-device NVIDIA ACE Small Language Model" and "GPU-accelerated exclusively on GeForce RTX GPUs". Its Steam page now names the model as Qwen3.5-0.8B. [NVIDIA, 13 March 2025](https://www.nvidia.com/en-us/geforce/news/nvidia-ace-naraka-bladepoint-inzoi-launch-this-month/), [Steam page](https://store.steampowered.com/app/2456740/inZOI/)
- Valve's accepted options for live AI with ongoing cost: in the price, microtransactions, a subscription, or one-off DLC, all through Steam payments (fetch-tool paraphrase). [official, Steamworks Content Survey FAQ](https://partner.steamgames.com/doc/gettingstarted/contentsurvey)

**Device coverage for local models**

- Steam Hardware Survey, November 2026 [official]: graphics memory 4 GB 5.62%, 6 GB 7.11%, 8 GB 35.01%, 12 GB 20.81%, 16 GB 17.07%, 24 GB 2.32%. System memory 16 GB 41.39%, 32 GB 37.38%. Windows 93.57%, Linux 4.18%, macOS 2.25%. [Steam Hardware Survey](https://store.steampowered.com/hwsurvey/)
- Chrome's built-in Prompt API (Gemini Nano) [official, last updated 21 October 2026]: on the web from Chrome 148. Windows 10 or 11, macOS 13+, Linux, and ChromeOS on Chromebook Plus; Android and iOS "not yet supported". Needs at least 22 GB free storage and either a GPU with more than 4 GB of memory or a CPU with 16 GB RAM and four cores. Supports English, Japanese, Spanish, German and French, and JSON Schema output constraints. A cross-origin iframe needs `allow="language-model"`. No data is sent to Google. [Chrome for Developers](https://developer.chrome.com/docs/ai/prompt-api)
- Edge's Prompt API [official, updated 23 November 2026]: "available as a developer preview" from Edge 158, by local flag or origin trial. It uses a 2.3-billion-parameter model (Aion Instruct), needs 20 GB of storage and 3 GB of graphics memory, and supports JSON-schema-constrained output. Microsoft warns the model "can potentially behave in ways that are unreliable, inaccurate, unfair, or offensive". [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/prompt-api)
- WebLLM runs open models in the browser on WebGPU with an OpenAI-style API and JSON mode, and caches downloaded weights in the browser. [official project](https://github.com/mlc-ai/web-llm). WebGPU reached 88.46% of global browser usage in November 2026 (Firefox off by default). [third party, caniuse.com with StatCounter data](https://caniuse.com/webgpu)

### Inferences

- Subscriptions and credit packs exist where every turn is a long, open-ended generation. This game's model work is small (label one email, restyle about 25 words), so by the numbers in section 6 it does not need metering.
- AI Dungeon halving credits for app-store subscribers shows store fees being passed straight to the player. A mobile version would face the same squeeze.
- Infinite Craft's trick, calling the model once per new input and reusing the result, does not carry over to free-text emails, which are nearly always unique. The equivalent here is the scripted fallback, which already makes the model optional.
- On-device models are realistic on gaming PCs: at least 82% of surveyed Steam machines report 6 GB or more of graphics memory (sum of the rows above). They are not realistic on phones, and browser-built-in models are desktop-only and uneven (Chrome's needs 22 GB of free disk; Edge's is a preview).
- The design tolerates a weak model better than most games: a bad reading is checked against the email and a bad rewrite falls back to the script. Whether a 1-to-3-billion-parameter model reads emails well enough is a test to run, not something these sources answer.
- Inside a Claude artifact, local models are doubtful. Requests to other hosts are blocked, so weights cannot be downloaded, and the built-in browser model needs an iframe permission the page does not control (see section 7).

### Gaps

- No developer post-mortem with a real inference bill was retrieved.
- Suck Up!'s price, its Steam record and its reported early token system were not verified. Other titles (Whispers from the Star, Dead Meat, Retail Mage, Vaudeville, Death by AI) were not researched.
- What AI Dungeon credits buy per action, and AI Roguelite's subscription price.
- The share of real devices that meet Chrome's Gemini Nano requirements.
- No benchmark of small local models on this game's reading task.

## 5. Inference prices in December 2026

### Takeaway

The cheapest capable hosted tier from each of the three large vendors costs about $0.10 per million input tokens and $0.40 to $0.50 per million output tokens, and small open-weight models on commodity hosts cost a half to a fifth of that. Cached input is billed at about a tenth, but each vendor has a minimum prompt size (512 to 4,096 tokens) below which nothing is cached.

### Cited Findings

**Anthropic** [official pricing page](https://platform.claude.com/docs/en/about-claude/pricing), per MTok:

| Model | Input | 5-min cache write | 1-hour cache write | Cache read | Output |
|---|---|---|---|---|---|
| Claude Haiku 5.5 (prompts up to 100K tokens) | $0.10 | $0.125 | $0.20 | $0.01 | $0.50 |
| Claude Haiku 4.5 | $1 | $1.25 | $2 | $0.10 | $5 |
| Claude Sonnet 5.5 | $2 | $2.50 | $4 | $0.10 | $10 |
| Claude Opus 5.5 | $4 | $5 | $8 | $0.20 | $20 |

- Haiku 5.5 above 100K-token prompts: $0.50 input, $2.50 output. Batch API: "50 percent discount on both input and output tokens". "The Claude API has no free tier". "Claude 4.7 and later models ... use a newer tokenizer ... produces approximately 30% more tokens for the same text." [same page](https://platform.claude.com/docs/en/about-claude/pricing)
- Prompt caching [official docs](https://platform.claude.com/docs/en/build-with-claude/prompt-caching): minimum cacheable prefix 512 tokens on Haiku 5.5, Sonnet 5.5 and Opus 5.5, and 4,096 on Haiku 4.5. A shorter prompt is processed without caching and without an error. Lifetime is 5 minutes by default or 1 hour at a higher write price, refreshed free on each hit. Caches match on an exact prefix and are isolated per organisation and per workspace. Reads cost 0.1x input on most models (0.05x on Sonnet 5.5 and Opus 5.5).
- Haiku 5.5 thinks by default (adaptive thinking, default effort medium) and thinking is billed as output. Source: the Claude API reference bundled with the coding tool, cached 3 November 2026, not the live docs.

**OpenAI** [official pricing page](https://developers.openai.com/api/docs/pricing), standard tier, per 1M:

| Model | Input | Cached input | Output |
|---|---|---|---|
| gpt-6-luna (up to 272K input) | $0.10 | $0.01 | $0.50 |
| gpt-4o-mini | $0.15 | $0.075 | $0.60 |
| gpt-5.6-luna | $0.20 | $0.02 | $1.20 |
| gpt-5.4-nano | $0.20 | $0.02 | $1.25 |
| gpt-5.4-mini | $0.75 | $0.075 | $4.50 |
| gpt-6.1-terra | $1.00 | $0.05 | $5.00 |
| gpt-6.2-sol | $2.00 | $0.10 | $10.00 |

- Batch and Flex are about half price (gpt-6-luna $0.05 / $0.25). Regional processing adds 10% on models released on or after 5 March 2026. [same page](https://developers.openai.com/api/docs/pricing)
- Prompt caching is automatic. On GPT-5.6 and later a prefix needs 1,024 tokens, caches last 30 minutes by default (12 hours on request), and cached input is billed at 0.1x, or 0.05x on some GPT-6 models. [official guide](https://developers.openai.com/api/docs/guides/prompt-caching)

**Google** [official pricing page](https://aistudio.google.com/docs/pricing), paid tier, per 1M:

| Model | Input | Output | Cached input |
|---|---|---|---|
| Gemini 2.5 Flash-Lite | $0.10 | $0.40 | $0.01 |
| Gemini 3.1 Flash-Lite | $0.25 | $1.50 | $0.025 |
| Gemini 3.5 Flash-Lite | $0.30 | $2.50 | $0.03 |
| Gemini 3.8 Flash and 3.6 Flash, to 31 Dec 2026 | $0.75 | $3.75 | $0.075 |
| Gemini 3.8 Flash and 3.6 Flash, from 1 Jan 2027 | $1.50 | $7.50 | $0.15 |
| Gemini 4 Hydrogen | $1.50 | $7.50 | $0.075 |

- Batch is half price. A free tier exists for Flash, Flash-Lite and Hydrogen models; content sent on it is used to improve products. [same page](https://aistudio.google.com/docs/pricing)
- Implicit caching is automatic on Gemini 2.5 and newer, with a minimum of 2,048 input tokens on Gemini 2.5 and 4,096 on Gemini 3 and later, and a discount of up to 90% (95% on Gemini 4). [official caching guide](https://aistudio.google.com/docs/caching)

**Open-weight hosts** (input / output per 1M):

- DeepInfra: Llama 3.1 8B Turbo $0.02 / $0.04; Mistral Small 3.2 24B $0.075 / $0.20; Gemma 3 27B $0.08 / $0.16; Llama 3.3 70B Turbo $0.10 / $0.32; Llama 4 Scout $0.10 / $0.30. [official](https://deepinfra.com/pricing)
- Together: Qwen3.5 9B $0.17 / $0.25; GLM-5.3-Flash $0.15 / $0.50; DeepSeek V4.1 Flash $0.30 / $1.20. [official](https://www.together.ai/pricing)
- Cloudflare Workers AI: llama-3.1-8b-instruct-fp8-fast $0.045 / $0.384; llama-3.3-70b-fp8-fast $0.293 / $2.253. Free allocation "10,000 Neurons per day at no charge", then $0.011 per 1,000 Neurons. [official, modified 11 December 2026](https://developers.cloudflare.com/workers-ai/platform/pricing/)

**Trend, 2023 to 2026**

- March 2023: gpt-3.5-turbo launched at $0.002 per 1K tokens ($2 per million), "10x cheaper than our existing GPT-3.5 models". [official, OpenAI](https://openai.com/blog/introducing-chatgpt-and-whisper-apis)
- March 2024: Claude 3 Haiku at about $0.25 input / $1.25 output per million (derived from the page's worked examples). [official, Anthropic, 13 March 2024](https://www.anthropic.com/news/claude-3-haiku)
- July 2024: GPT-4o mini at $0.15 / $0.60, "more than 60% cheaper than GPT-3.5 Turbo"; cost per token "has dropped by 99% since text-davinci-003". [official, OpenAI, 18 July 2024](https://openai.com/index/gpt-4o-mini-advancing-cost-efficient-intelligence/)
- "For an LLM of equivalent performance, the cost is decreasing by 10x every year." [third party, Andreessen Horowitz, 12 November 2024](https://a16z.com/llmflation-llm-inference-cost/)
- Price declines for a fixed capability level range "from 9x to 900x per year". [third party, Epoch AI, 12 March 2025](https://epoch.ai/data-insights/llm-inference-price-trends)
- December 2026: Anthropic's fast tier is listed at a tenth of the previous generation ($1 / $5 for Haiku 4.5 against $0.10 / $0.50 for Haiku 5.5). [official](https://platform.claude.com/docs/en/about-claude/pricing)

### Inferences

- The three vendors have converged on the same floor, so the choice between them for this game is about quality on the reading task, terms and speed, not price.
- The floor moved little between July 2024 ($0.15 / $0.60) and December 2026 ($0.10 / $0.50). What fell was the price of a given quality: today's $0.10 models are far stronger than GPT-4o mini. Plan on flat per-token cost and rising quality, not on another tenfold cut.
- Prices can also rise. Google has announced a doubling for Gemini 3.8 Flash from 1 January 2027, and newer Flash-Lite generations cost more than older ones. A plan should name a price ceiling and keep the ability to switch model.
- Default-on thinking is a hidden output cost on the newest small models. For labelling and short rewrites it should be switched off or set low, and the bill checked.

### Gaps

- Groq's price page rendered without prices.
- The Anthropic minimum-cache table was read from the live page; the default-thinking behaviour was not rechecked against live docs.
- OpenAI's page does not state batch eligibility or cache minimums per model beyond the guide quoted.
- Prices on resold platforms (Bedrock, Vertex, Azure) were not read.

## 6. Cost per session for this game

### Takeaway

Measured from the game's own prompts, a full winning run uses about 39,000 input tokens and 7,400 output tokens, which is about $0.008 a run, $0.0002 an email and half to three quarters of a cent an hour on any of the $0.10 / $0.50 models, and about $0.15 a run on a Sonnet-class model. Prompt caching saves nothing with the prompts as built, and at most about a third if they are restructured.

### Cited Findings

**How the measurement was made**

- A throwaway read-only script outside the repository (`/tmp/claude-0/s/321906962878/scratchpad/measure/measure.ts`) imported `readerPrompt` and `writerPrompt` from `/home/user/warm-intro/src/llm.ts`, played the repository's test bots over seeds 1000 to 1019, and built the real prompt for every email sent and every reply event. Run on 2026-12-11.
- Tokens were counted with OpenAI's o200k_base tokenizer (gpt-tokenizer 4.1.2), which gave 4.19 characters per token across all prompts. Claude tokens could not be counted, because the session has no API credentials. Anthropic says its newer tokenizer yields about 30% more tokens, hence the "x1.3" column below. [official](https://platform.claude.com/docs/en/about-claude/pricing)
- Call pattern, from `/home/user/warm-intro/src/app.ts`: each sent email makes one read call (line 675) and one write call for its reply if the reply has no text yet (line 685). Each day-advance rewords up to three other pending replies (line 780). Both calls ask for the "quick" tier.

**Measured sizes (competent "careful" bot, 20 runs, all won, 664 emails, 770 reply events)**

| Item | Characters, mean (min to max) | Tokens, mean (min to max) |
|---|---|---|
| Reader prompt, whole | 3,081 (2,981 to 3,226) | 737 (705 to 776) |
| Reader, instructions that never change | 2,301 | 556 |
| Reader, recipient lines (name, role, organisation, profile) | 312 (274 to 356) | 65 (58 to 80) |
| Email body as written by the bot | 358 (262 to 477) | 82 (63 to 114) |
| Writer prompt, whole | 1,598 (1,406 to 1,878) | 380 (335 to 446) |
| Writer, rules that never change | 845 | 192 |
| Writer, character lines (name, role, organisation, voice) | 213 (193 to 240) | 51 (45 to 63) |
| Scripted draft handed to the writer | 128 (19 to 334) | 32 (7 to 79); 24 words (4 to 67) |

| Per run | Mean | Min to max |
|---|---|---|
| In-game day the run ended | 51 | 28 to 84 |
| Emails sent (read calls) | 33.2 | 26 to 41 |
| Reply events answering an email sent that day (write calls at most) | 34.5 | 27 to 42 |
| Other reply events (write calls at most) | 4.1 | 4 to 5 |
| Reader input tokens | 24,478 | 19,211 to 30,228 |
| Writer input tokens | 14,626 | 11,840 to 17,460 |
| Writer output tokens at the prompt's own word limit | 2,384 | 1,938 to 2,864 |

- Longer emails: the reader prompt is about 688 tokens for a 150-character email, 713 for 300, 769 for 600, 881 for 1,200 and 1,108 for the 2,400-character cap.
- A one-email-a-day bot won 19 of 20 runs with 25 emails and about 29 reply events, so about a quarter less than the figures above.
- The writer prompt limits the reply to `max(30, 1.35 x draft words + 12)` words. Measured, that limit averages 46 words (30 to 102). The brief's assumption of 60 to 150 words per reply is higher than the game allows today.
- A sample reading as JSON is 102 tokens compact and 166 pretty-printed, consistent with the brief's 150.

**Token budget for one run (mean)**

- Input: 24,478 + 14,626 = about 39,100 tokens. Output: 33.2 x 150 + 2,384 = about 7,400 tokens. Per email: about 1,180 in and 220 out.

**Cost at each price point (prices from section 5, read 11 December 2026; no caching)**

| Model | $ in / out per M | Per email | Per run | Per hour (run takes 90 to 60 min) | Run if tokens are x1.3 | Run with 105-word replies | Heavy run (45 emails of 1,200 characters) |
|---|---|---|---|---|---|---|---|
| DeepInfra Llama 3.1 8B Turbo | 0.02 / 0.04 | $0.00003 | $0.0011 | $0.0007 to $0.0011 | $0.0014 | $0.0012 | $0.0017 |
| DeepInfra Mistral Small 3.2 24B | 0.075 / 0.20 | $0.00013 | $0.0044 | $0.0029 to $0.0044 | $0.0057 | $0.0050 | $0.0070 |
| Cloudflare llama-3.1-8b fast | 0.045 / 0.384 | $0.00014 | $0.0046 | $0.0031 to $0.0046 | $0.0060 | $0.0057 | $0.0068 |
| DeepInfra Llama 3.3 70B Turbo | 0.10 / 0.32 | $0.00019 | $0.0063 | $0.0042 to $0.0063 | $0.0081 | $0.0072 | $0.0099 |
| Gemini 2.5 Flash-Lite | 0.10 / 0.40 | $0.00021 | $0.0069 | $0.0046 to $0.0069 | $0.0089 | $0.0081 | $0.0107 |
| Claude Haiku 5.5 | 0.10 / 0.50 | $0.00023 | $0.0076 | $0.0051 to $0.0076 | $0.0099 | $0.0091 | $0.0117 |
| GPT-6 Luna | 0.10 / 0.50 | $0.00023 | $0.0076 | $0.0051 to $0.0076 | $0.0099 | $0.0091 | $0.0117 |
| GPT-4o mini | 0.15 / 0.60 | $0.00031 | $0.0103 | $0.0069 to $0.0103 | $0.0134 | $0.0121 | $0.0160 |
| GPT-5.4 nano | 0.20 / 1.25 | $0.00051 | $0.0170 | $0.0114 to $0.0170 | $0.0221 | $0.0208 | $0.0259 |
| Gemini 3.1 Flash-Lite | 0.25 / 1.50 | $0.00063 | $0.0208 | $0.0139 to $0.0208 | $0.0271 | $0.0254 | $0.0317 |
| Gemini 3.5 Flash-Lite | 0.30 / 2.50 | $0.00091 | $0.0301 | $0.0201 to $0.0301 | $0.0392 | $0.0377 | $0.0450 |
| Gemini 3.8 Flash, to 31 Dec 2026 | 0.75 / 3.75 | $0.0017 | $0.057 | $0.038 to $0.057 | $0.074 | $0.068 | $0.088 |
| GPT-5.4 mini | 0.75 / 4.50 | $0.0019 | $0.063 | $0.042 to $0.063 | $0.081 | $0.076 | $0.095 |
| Claude Haiku 4.5, GPT-6.1 Terra | 1 / 5 | $0.0023 | $0.076 | $0.051 to $0.076 | $0.099 | $0.091 | $0.117 |
| Gemini 3.8 Flash, from 1 Jan 2027 | 1.50 / 7.50 | $0.0034 | $0.114 | $0.076 to $0.114 | $0.148 | $0.137 | $0.175 |
| Claude Sonnet 5.5, GPT-6.2 Sol | 2 / 10 | $0.0046 | $0.152 | $0.101 to $0.152 | $0.197 | $0.182 | $0.234 |
| Claude Opus 5.5 | 4 / 20 | $0.0091 | $0.304 | $0.202 to $0.304 | $0.395 | $0.364 | $0.468 |

- Range by run length on Claude Haiku 5.5: $0.0069 for 30 emails, $0.0076 for 33, $0.0103 for 45. On Sonnet 5.5: $0.137, $0.152, $0.206.
- Reply length matters little: on Haiku 5.5 a run costs $0.0079 with 60-word replies and $0.0103 with 150-word replies.
- The worst honest run (45 emails at the 2,400-character cap) costs $0.0127 on Haiku 5.5 or GPT-6 Luna and $0.254 on Sonnet 5.5.

**With prompt caching**

- As built, caching saves nothing on any provider. Two reader prompts share only 29 tokens (143 characters), because a one-off tag name sits in the second line, and two writer prompts for the same character share 221 tokens. Both are below every minimum in section 5 (512, 1,024, 2,048, 4,096). So the "with caching" figures equal the table above.
- If restructured for Claude Haiku 5.5 (the 556-token reader instructions first; the writer's 192-token rules plus all ten voices, 381 tokens, first; per-call parts last), calculated cost per run is as follows. The 512-token minimum is counted in Claude's own tokens, which should run higher than these o200k_base counts, so both prefixes should clear it.

| Cache hit rate | Haiku 5.5 run | Against $0.0076 | Sonnet 5.5 run | Against $0.152 |
|---|---|---|---|---|
| 100% | $0.0053 | 31% lower | $0.101 | 33% lower |
| 90% | $0.0057 | 25% lower | $0.111 | 27% lower |
| 70% | $0.0067 | 12% lower | $0.130 | 14% lower |
| 50% | $0.0076 | no saving | $0.150 | 1% lower |

- Caching the reader alone, with no padding of the writer prompt, gives $0.0059 on Haiku 5.5 (22% lower) at full hits.
- Best case by price point (restructured prompts, every call a cache hit; calculated, not measured):

| Model and its caching rule | Per email | Per run | Per hour | Against uncached |
|---|---|---|---|---|
| Claude Haiku 5.5 (512-token minimum, read at 0.1x) | $0.00016 | $0.0053 | $0.0035 to $0.0053 | 31% lower |
| GPT-6 Luna (1,024-token minimum, static parts padded to reach it, read at 0.1x) | $0.00017 | $0.0057 | $0.0038 to $0.0057 | 25% lower |
| GPT-6.1 Terra (same padding, read at 0.05x) | $0.0016 | $0.053 | $0.035 to $0.053 | 31% lower |
| Claude Sonnet 5.5 (512-token minimum, read at 0.05x) | $0.0030 | $0.101 | $0.067 to $0.101 | 33% lower |
| GPT-6.2 Sol (same padding, read at 0.05x) | $0.0032 | $0.105 | $0.070 to $0.105 | 31% lower |
| Claude Opus 5.5 (512-token minimum, read at 0.05x) | $0.0061 | $0.202 | $0.135 to $0.202 | 33% lower |
| Claude Haiku 4.5 (4,096-token minimum), all Gemini models (2,048 or 4,096), open-weight hosts (no caching price read) | same as the uncached table | same | same | no saving |

- The Batch discount (50%) does not apply to live play, because batch calls are asynchronous.

**What a $15 to $20 one-time price could afford** (assuming Valve's standard 30% share, so $10.50 to $14.00 a sale before taxes, refunds and regional pricing)

| Model class | 10 hours of play | 20 hours | 100 hours | Runs until inference equals net revenue |
|---|---|---|---|---|
| $0.10 / $0.50 tier ($0.0076 a run) | $0.05 to $0.08 | $0.10 to $0.15 | $0.51 to $0.76 | about 1,380 ($15) to 1,840 ($20) |
| $1 / $5 tier ($0.076 a run) | $0.51 to $0.76 | $1.01 to $1.52 | $5.07 to $7.60 | about 140 to 180 |
| $2 / $10 tier ($0.152 a run) | $1.01 to $1.52 | $2.03 to $3.04 | $10.13 to $15.20 | about 70 to 90 |

- At the cheapest tier, 100 hours of play costs 4% to 7% of the net revenue from one sale. At a Sonnet-class tier it costs roughly all of it.

**What a free web version could afford**

- 100 full runs a day costs about $23 a month at the cheapest hosted tier, 1,000 a day about $228, 10,000 a day about $2,280. On a Sonnet-class model 1,000 runs a day is about $4,560 a month.
- Cloudflare's free allocation (about $0.11 a day) covers about 24 runs a day at $0.0046 a run.
- One maximum-length read call costs about $0.0002 on a $0.10 / $0.50 model, so 10,000 scripted abuse calls cost about $1.86.

### Inferences

- Inference is not the binding cost. On the cheapest tier a $15 to $20 price funds more play than almost any buyer will do, so the price should be set on market grounds (see the other notes), not on token cost.
- The model tier is the real cost decision. Moving from a $0.10 tier to a Sonnet-class tier multiplies the bill by 20 and turns heavy players into a loss without a cap. The reading task (closed labels, checked against the email) is the kind of work the cheapest tier exists for.
- Caching is not worth engineering now: the most it can save on the cheapest tier is about a quarter of a cent a run. It becomes worth it if prompts grow, for example with thread history or worked examples. A design five times heavier still costs only about $0.04 a run on the cheapest tier and about $0.76 on a Sonnet-class tier.
- If caching is wanted later, the change is small: move the constant instructions to the front and keep the one-off tag name and the email at the end. The one-off tag is a security measure (rule 4), so it should move, not go.
- A free public version cannot rest on free tiers (they are tiny, and Gemini's is barred for EEA, UK and Swiss users). The workable shapes are: scripted replies for everyone with model wording as the paid upgrade, a capped free demo, or the player's own Claude account through the artifact.
- Any hosted version needs a small server in front of the model to hold the key and cap use per account. A key cannot ship inside a page. That server is a new system, which the project's working agreement says to propose first.
- The brief's 60-to-150-word replies would need a prompt change. The cost effect is small (about 4% to 36% more per run on a $0.10 / $0.50 model), so reply length can be chosen on feel.

### Gaps

- Claude token counts are estimated, not measured. Other vendors' tokenizers also differ from o200k_base by an unknown amount.
- The bots write emails of 165 to 517 characters. Real players may write longer, so the heavy-run column is the safer planning figure.
- Actual output lengths were not sampled from a live model, since no model was called. Thinking tokens, if left on, would add to output.
- Real play time per run (60 to 90 minutes) is the brief's figure, not measured.
- Taxes, refunds, regional pricing and payment fees were not modelled in the net-revenue figures.

## 7. What a published Claude artifact can do today

### Takeaway

A published artifact can call Claude on the viewer's own account at no cost to the owner, keep each player's state and shared rows in a built-in database, and show who is viewing, but only for signed-in Claude users the owner has shared it with. It suits playtests and a friends league, not a mass-market release.

### Cited Findings

Source for most items: the capability documentation returned by the artifact tools on 2026-12-11 (`describe_capabilities` and the pages guide, runtime contract 0.2.110). This is tool output with no public URL. Nothing was published, edited, shared or deleted.

**Who pays for model calls, and limits (`sample`)**

- The capability lets a page "ask Claude from the published artifact, on the viewer's own Claude account". "A call that reaches Claude spends the VIEWER's own Claude usage, so the first call in a view asks the viewer to allow it"; a refusal rejects calls for the rest of that view.
- Public confirmation: "Their API usage counts against their subscription, not yours." "You pay nothing for their usage." "No one needs to manage API keys." [official, Claude blog, 25 July 2025](https://claude.com/blog/claude-powered-artifacts)
- Limits: "A couple of calls run at once for a viewer, a few more wait their turn, and a flood rejects `rate_limited`", which can also mean the viewer's own usage limit. Input is capped at 256 KiB. "there is no system prompt the page controls", and each call is memoryless.
- Model choice is by tier (quick, default, complex, inherit). Quick is "the fastest ... it does not think first"; "The platform may serve a nearby cheaper tier when the viewer's plan lacks the one asked for"; "on `"quick"` a short prompt answers in a second or two".
- Identical calls are cached for the viewer for five minutes by default.
- Calls work only inside a Claude viewer frame. On the artifact's own host, or in any other copy of the file, there is no model access, which is when this game's pattern reader and scripted replies take over.

**Keeping data between visits**

- Browser storage: "localStorage, sessionStorage and IndexedDB keep data in one viewer's browser. It survives a republish, reaches no other viewer or device ... and may be missing or throw". The game saves runs this way today (`/home/user/warm-intro/src/app.ts`, lines 83 to 126).
- The `db` capability "keeps data outside the page: shared rows, per-person state, data Claude reads". It is unavailable to signed-out viewers. "`data/users/<id>/` is private even from the owner".

**Sharing data between viewers (leaderboards, friend leagues)**

- `db` shared documents: "By default signed-in people read shared docs, Contributors (`interact`) and up overwrite/delete, Viewers/Commenters never write, nor do outsiders with the link." Per-path rules allow patterns such as everyone reads and each person writes only their own row. It supports queries with ordering and limits, and live updates. Warnings: "No secrets; shared data is untrusted", and "`self` is a rule, not encryption".
- `user`: "who is viewing this page ... the owner's organization and invited guests (`guest: true`); others are absent". Ids are opaque; names need an extra profile scope.
- `room`: live presence and events for people who have the page open at the same moment; "NOTHING persists".
- `artifact`: a page can republish itself with embedded state, for viewers with write access.

**How an artifact is shared**

- "A new artifact is visible to its owner only. This server cannot change who can see an artifact; the owner shares it from its page on claude.ai." Each version is reviewed before it can be shared outside the owner's organisation.
- Sharing options by plan: "Anyone with the link" on all plans (on Free, only for documents, slides and sheets); specific people or the whole organisation on Team and Enterprise; email invitations (beta) on Pro, Max, Ultra, Team and Enterprise. Viewers who are not signed in, or who are outside the owner's organisation, find that parts using Claude do not work. Features that use Claude count against the viewer's own usage limits. [official, Claude help centre](https://support.claude.com/en/articles/9547008-publishing-and-sharing-artifacts)
- An artifact can be installed as a desktop app from the Claude desktop app.
- In Team or Enterprise organisations, owners and editors can see who opened an artifact.

**Page restrictions**

- "fetch, XMLHttpRequest and WebSocket to other hosts are blocked". Scripts must be inline or from a short list of CDNs. A page can be up to 16 MiB. Service workers, WebRTC and downloads are blocked.

### Inferences

- For the owner, the artifact is a zero-cost way to put the model-backed game in front of testers: each tester's Claude plan pays, and section 6 shows the load per run is small (about 39,000 input and 7,400 output tokens on the fastest tier). How much of a plan's allowance that uses is not published.
- The audience is capped at people with Claude accounts whom the owner can share with, and each must approve model use on first call. That is a playtest channel and perhaps a community showcase, not a storefront.
- A leaderboard or friends league is buildable with `db` (each player writes their own row, all read) plus `user` for identity, among signed-in viewers. Scores written by the page are forgeable. Because a run replays exactly from its seed (rule 7), a stored run could in principle be re-checked by replaying it, which is worth testing before promising a fair board.
- Moving saves from localStorage to per-person `db` state would give cross-device saves inside Claude. It changes storage, so rule 8 (never break a stored run) applies.
- In-browser local models are unlikely inside the artifact: weights cannot be fetched from other hosts, and the built-in browser model needs an iframe permission the page does not set.

### Gaps

- The capability text says a page from outside the viewer's organisation can still be answered by "a released model", while the help article says Claude features do not work for outside viewers. How a public-link viewer of a personal-plan owner's artifact is treated needs a live test.
- Exact numbers for per-viewer rate limits, `db` quotas and document size caps were not listed in what I read.
- How much of a Free, Pro or Max plan's allowance one run consumes is not published.
- Whether an artifact may be linked from a commercial store page, or used commercially at all, was not checked against Anthropic's consumer terms.

## Decision-relevant takeaways

- Model cost is small enough to ignore in pricing: about $0.008 a full run and under one cent an hour on any $0.10 / $0.50 model (prices of 11 December 2026). A $15 to $20 one-time price carries it with a per-account cap.
- The tier choice is the cost decision. A Sonnet-class model costs about $0.15 a run, 20 times more, and 100 hours of play would then consume roughly the whole net revenue of a sale.
- Prompt caching does nothing with today's prompts and would save a quarter to a third at best if they were restructured. Leave it until prompts grow.
- The game caps replies at 30 to 102 words (mean 46), below the 60 to 150 assumed in the brief. Lengthening them costs little.
- On Steam the game must declare Live-Generated AI, describe its guardrails, and will show an "AI Generated Content Disclosure". AI-written narrative or art needs the Pre-Generated declaration too. Live AI cost must be recovered through Steam payments.
- One first-launch notice, one consent step for sending text to a model provider, and one "report this reply" control would together cover the rules read here for Steam, Microsoft 11.16, Google Play and Apple 5.1.2(i), and the cautious reading of EU Article 50.
- In the EU, Article 50 has applied since 2 August 2026. The Commission's guidelines of 5 November 2026 name single-player NPCs as an obvious-AI example, but say the exception is narrow and fails where children may not find it obvious.
- Keeping characters strictly on game business keeps the game inside the video-game exemption in the US companion-chatbot laws. Memory of the player's personal life or emotional probing would change that.
- About 8% of core Steam buyers refuse AI-disclosed games and about 31% are negative, while about half of new releases now disclose AI. Backlash has centred on undisclosed AI and on AI replacing art, voice and writing, and at least one award (the Indie Game Awards) excludes any generative AI use.
- The Claude artifact is a free playtest channel (the viewer's account pays, and `db` can hold saves and a small league), not a route to market. A commercial release needs its own server to hold a key, cap use, and accept the terms of a paid model provider.

## Could not verify

- Valve's own January 2024 announcement text (page body did not render), and an October 2026 Valve statement mentioned by unofficial blogs.
- Epic's, Nintendo's and PlayStation's positions on generative AI, and Tim Sweeney's reported remarks on AI labels.
- Discord's revenue share and its Developer Policy clauses on AI and user data (403).
- The Indie Game Awards' rule text: `www.indiegameawards.gg` has to be allowed in the session's network settings before it can be read. Rules for IGF, BAFTA and The Game Awards.
- Original pages for Quantic Foundry (403), Circana via GameSpot (403), G2A (503), The Verge on Crimson Desert (blocked) and PC Gamer's January 2026 Steam article (truncated). Their figures above are marked as summaries or come through other outlets.
- Totally Human Media's counts of AI-disclosing Steam games (7% of the catalogue in mid-2025; about 8% or 10,258 titles in November 2025), seen only in search snippets.
- Suck Up!'s price, its Steam record and its early token system. Pricing and inference arrangements for other live-LLM games.
- California SB 243's statute text (403) and its private right of action; the Omnibus regulation number and date; later 2026 state laws seen only as snippets.
- Claude token counts for the game's prompts (no API credentials), real model output lengths, and whether small local models read emails well enough.
- How artifacts treat viewers outside the owner's organisation, and the exact rate and storage limits.
- Three planned searches were not run because the search allowance ran out: Epic and itch.io stance, ratings-board AI criteria, and Suck Up!'s costs. A follow-up session with a fresh search allowance could close these.
