// What a person will tell you about their own position if you ask them on a call.
//
// These are true statements about hidden state, put in the first person: what they could pay, what
// they need before they would rely on the product, what an investor would have to see. Asking is how
// a founder finds out; nothing here changes what the rules decide. Figures are rounded or given as a
// range, the way people state them out loud.

import { PROFILE_BY_ID } from "./characters.ts";
import { feat } from "./product.ts";
import { canAskIntro, CFG, mrrNeeded, openToIntro, standing, topicLabel } from "./rules.ts";
import { CONCERN_FEATURE } from "./world.ts";
import { roundTo } from "./rng.ts";
import * as sel from "./selectors.ts";
import type { CharType, GameState, Topic } from "./types.ts";
import { money, moneyShort } from "./writer.ts";

export interface Known {
  on: Topic[]; // subjects a reader may label the question with
  kw: RegExp; // how the question tends to be worded, for the pattern reader
  say: string;
}

const CONCERN: Partial<Record<Topic, string>> = {
  price: "What worries me most is the cost.",
  onboarding: "What worries me most is the time it takes to get going. I have none to spare.",
  accuracy: "What worries me most is whether I can trust what it produces.",
  integration: "It has to work with what we already use, or it is more work, not less.",
  security: "Nothing gets in here without passing our security review.",
};

// "what worries you" and "what would you need" are different questions, and get different answers
const WORRY = /worr(?:y|ied|ies)|concerns?|hesita|afraid|scares?|nervous|doubts?|what(?:'s| is| are) (?:stopping|holding)|holding you back|in the way|biggest (?:risk|fear|problem)/i;
const NEED = /what (?:do|would|will) you (?:need|want|have to see)|what(?:'s| is| are) missing|what would it take|deal.?breaker|must.?have|requirements?|before you (?:would|could|can)|need to see|what matters|to (?:say|get to) yes|rely on it/i;
const EITHER = new RegExp(`${WORRY.source}|${NEED.source}`, "i");

const HOW_IS_IT = /how(?:'s| is| are| has| have) (?:it|that|the pilot|the trial|everything|things|we|the product)\b[^?.]*(?:going|been|working|doing|holding)|so far|any (?:problems?|issues?|complaints?|trouble)|happy with|working for you|feedback|how do you (?:like|find)|(?:will|would|are) you (?:going to )?(?:sign|stay|keep|renew|convert|continue)|waiting (?:on|for)|anything (?:else )?(?:you need|missing|we can do|i can do)|what else (?:do|would|can)/i;
const WHO_ELSE = /who else (?:should|could|can|do|would|might)|anyone else|anybody else|introduc|referr?al|know (?:anyone|anybody|someone|others|other people)|other (?:owners|people|founders|investors|customers|buyers) (?:like|who|i should)|put me in touch|point me to/i;

/** Everything this person will say about their own position, if asked. */
export function known(s: GameState, charId: string): Known[] {
  return [...position(s, charId), ...introductions(s, charId)];
}

/** Whether they would put their name behind you, which is what an introduction is. */
function introductions(s: GameState, charId: string): Known[] {
  const c = s.chars[charId]!;
  const p = PROFILE_BY_ID[charId];
  if (!p || c.blocked) return [];
  const who = p.knows.map((id) => s.chars[id]).filter((t) => t && openToIntro(t)).map((t) => PROFILE_BY_ID[t!.id]!.first);
  const cap = c.type === "candidate" && c.stage === "hired" ? 6 : 3;
  const on: Topic[] = ["proof"];
  let say: string;
  if (!who.length) say = "I can't think of anyone I know that you have not already reached.";
  else if (c.introsGiven >= cap) say = "I have made the introductions I am going to make for now.";
  else {
    // how they stand toward you before the asking itself is weighed; the wording can still move it a little either way
    const w = c.trust + standing(c);
    const swing = 80 * CFG.TEXT_CAP;
    if (!canAskIntro(c) || w + swing < CFG.INTRO_BAR) say = "I don't know you well enough yet to put my name behind you.";
    else if (w - swing >= CFG.INTRO_BAR) say = `I could introduce you to ${who.slice(0, 2).join(" or ")}. Ask me and I will do it.`;
    else say = "Maybe. Ask me properly and I will think about it.";
  }
  return [{ on, kw: WHO_ELSE, say }];
}

function position(s: GameState, charId: string): Known[] {
  const c = s.chars[charId]!;
  const out: Known[] = [];
  if (c.type === "customer") {
    if (c.fit < 0.3) {
      out.push({ on: ["product", "proof"], kw: EITHER, say: "To be plain with you, this is not a problem I have." });
      return out;
    }
    const lo = roundTo(c.budget * 0.75, 10);
    const hi = roundTo(c.budget * 1.1, 10);
    out.push({
      on: ["price"], kw: /budget|afford|spend|price range|how much (?:can|could|would|do|are) you|what (?:can|could|would) you pay|willing to pay/i,
      say: `I could see paying somewhere between ${money(lo)} and ${money(hi)} a month for something like this. Above that it gets hard.`,
    });
    // what stands between them and trying it
    const needs: Known[] = [];
    for (const f of c.needs) {
      if (!s.features[f].shipped) needs.push({ on: ["product", "integration", "security", "onboarding", "accuracy"], kw: NEED, say: `I would need ${feat(s, f).ask} before I could rely on it.` });
    }
    const refs = Math.ceil(c.refsNeeded - sel.refCount(s));
    if (refs > 0) {
      needs.push({
        on: ["proof"], kw: new RegExp(`references?|who else (?:uses|is using|has|have)|other customers|talk to (?:someone|a customer|one of)|be the first|first customer|${NEED.source}`, "i"),
        say: refs > 1 ? "I would want to talk to a couple of customers like us who already use it." : "I would want to talk to one customer like us who already uses it.",
      });
    }
    if (s.productQ < c.qualityBar - 0.1) needs.push({ on: ["product", "proof"], kw: NEED, say: s.productQ < 0.2 ? "There is not enough of it yet for me to try." : "From what I have seen, it is not finished enough for us yet." });
    const worry = CONCERN[c.concern];
    // with nothing else in the way, the worry is also the answer to "what would you need?"
    if (worry && !c.concernResolved) out.push({ on: [c.concern], kw: needs.length ? WORRY : EITHER, say: worry });
    else if (!needs.length) out.push({ on: ["product", "proof"], kw: EITHER, say: c.price > 0 ? "Nothing more. I have what I need to decide." : "Nothing beyond a price I can live with, in writing." });
    out.push(...needs);
    if (c.stage === "interested") {
      out.push({ on: ["timeline"], kw: /how long|trial|pilot|try it|test it|timeline|how soon/i, say: `If we tried it, I would want about ${c.pilotDays} days before deciding.` });
    }
    if (c.stage === "pilot") {
      // what the end of the pilot will turn on, said before it gets there
      const owed = CONCERN_FEATURE[c.concern];
      const q = s.productQ + (c.issueHandled ? 0.05 : 0) + (sel.hasRole(s, "sales") ? 0.03 : 0);
      out.push({
        on: ["product", "proof"], kw: HOW_IS_IT,
        say: c.promised && owed && !s.features[owed].shipped ? `I am still waiting for ${feat(s, owed).ask}. You told me it does that.`
          : c.issueOpen ? "I wrote to you about a problem, and I am still waiting for a real answer."
          : q >= c.qualityBar && c.trust >= 25 ? "It does what you said. If that holds, I will keep it."
          : "It is rougher than I hoped. If it stays like this I will need more time, or I will stop.",
      });
    }
    if (c.stage === "signed") {
      // what next month's decision to stay will turn on
      const gap = c.needs.find((f) => !s.features[f].shipped);
      const stretched = sel.accounts(s) / sel.capacity(s) - 1;
      out.push({
        on: ["product", "proof"], kw: HOW_IS_IT,
        say: gap ? `I am staying for now, but I am still waiting for ${feat(s, gap).ask}.`
          : stretched > 0.2 ? "The product is fine. Getting hold of someone when I need help has become slow."
          : s.productQ < 0.5 ? "It does the job, though it is rough around the edges."
          : "It does the job. I have no complaints.",
      });
    }
    return out;
  }
  if (c.type === "investor") {
    const bar = mrrNeeded(s, c);
    out.push({
      on: ["traction", "proof"], kw: /what would (?:you|it) (?:need|take)|how much (?:revenue|mrr|traction)|what(?:'s| is) (?:your|the) bar|numbers (?:do|would) you need|need to see|when would you/i,
      say: c.stage === "committed" ? "I am already in. You need nothing more from me."
        : c.stage === "termsheet" ? "My offer is on the table. It is yours to take."
        : `I would want to see about ${money(bar)} a month in revenue before I ${c.lead ? "led a round" : "wrote a check"}. I count pilots at half until they convert.`,
    });
    out.push({
      on: ["round", "valuation"], kw: /check size|how much (?:do|would|could|can) you (?:usually |typically |normally )?(?:invest|write|put in|lead)|how (?:big|large|much)(?: of)?(?: a| is (?:your|the))? check|(?:usual|typical|normal)(?:ly)? (?:check|invest|write)|size of (?:your|the) (?:check|round)/i,
      say: c.lead ? `When we lead, we put in about ${moneyShort(c.check)}.` : `I write checks of about ${moneyShort(c.check)}.`,
    });
    out.push({
      on: ["product", "mission"], kw: /\bfit\b|thesis|usually (?:invest|back)|your (?:area|focus)|why (?:not|would)|what do you (?:look|invest)/i,
      say: c.thesisFit >= 0.7 ? "This is squarely the kind of company I back." : c.thesisFit >= 0.5 ? "It is close to what I usually do, though not the center of it." : "It is outside what I usually do, so the bar is higher for me.",
    });
    if (c.fomo > 1.5 && sel.socialProof(s, c.id) === 0) out.push({ on: ["round"], kw: /who else|other investors|the round|anyone else/i, say: "I care who else is in the round. So far I see nobody." });
    const decided = c.stage === "committed" || c.stage === "termsheet";
    if (s.job && !decided) out.push({ on: ["team", "timeline"], kw: EITHER, say: "I do not back founders who still have another job." });
    else if (sel.teamScore(s) < 0.6 && !decided) out.push({ on: ["team"], kw: EITHER, say: "I would want to see more of a team around you." });
    return out;
  }
  out.push({
    on: ["salary"], kw: /salary|\bpay\b|compensation|\bcomp\b|what are you (?:looking for|expecting)|how much (?:do|would) you (?:want|need|expect|make)|your number/i,
    say: `I am looking for about ${money(c.salaryAsk)} a year and around ${c.equityAsk}% in equity.`,
  });
  out.push({
    on: ["salary", "equity"], kw: /equity|stock|options|shares|stake|trade/i,
    say: c.wSalary > 0.6 ? "Salary matters more to me than equity right now." : "I would trade some salary for a real stake.",
  });
  out.push({
    on: ["runway"], kw: new RegExp(`runway|risk|stable|safe|secure|leave your job|(?:make|made|making) the (?:jump|move|leap)|${EITHER.source}`, "i"),
    say: `I would need to see at least ${c.riskMinRunway} months of runway, or money already committed, before I left a job for this.`,
  });
  out.push({
    on: ["mission", "tech", "product", "team"], kw: /what (?:do|would) you (?:care|want|look)|what matters|why would you|what(?:'s| is) important|excite/i,
    say: `What I care about most is ${topicLabel(c.motivator)}.`,
  });
  out.push({
    on: ["timeline"], kw: /other offers?|another offer|deadline|timeline|how soon|when (?:do|would|can|could) you|decide by|talking to (?:anyone|others|other)/i,
    say: c.deadlineDay > s.day ? `I have another offer that I have to answer by day ${c.deadlineDay}.` : "There is no other offer with a date on it right now.",
  });
  return out;
}

/** Is this line a question put to the other person? */
export function isQuestion(line: string): boolean {
  return /\?/.test(line) ||
    /(?:^|[.!:;]\s+|\b(?:so|and|but|ok|okay|well|also|then|now)[, ]+)(?:what(?:'s|s)?|how|who|when|why|where|which|would you|do you|are you|can you|could you|is there|are there|tell me)\b/i.test(line);
}

/** Does the line ask about something this person has a position on? */
export function asksAbout(s: GameState, charId: string, line: string): boolean {
  return known(s, charId).some((k) => k.kw.test(line));
}

/** What someone says, without a model, to a question they have no ready answer for. It points at what they can answer. */
export function deflection(type: CharType): string {
  return type === "customer" ? "I don't have a good answer to that. Ask me what it could cost, or what would stop me."
    : type === "investor" ? "I don't have a good answer to that. Ask me what I would need to see."
    : "I'm not sure what to say to that. Ask me what I would need to make the jump.";
}

/**
 * Without a model to phrase it: the one or two things this line asks about, as they would say them.
 * `already` holds what they have told you on this call; they do not say the same thing twice.
 */
export function volunteered(s: GameState, charId: string, line: string, already: string[] = []): { text: string; facts: string[] } {
  if (!isQuestion(line)) return { text: "", facts: [] };
  const facts: string[] = [];
  let repeats = 0;
  for (const k of known(s, charId)) {
    if (!k.kw.test(line) || facts.includes(k.say)) continue;
    if (already.includes(k.say)) repeats++;
    else if (facts.length < 2) facts.push(k.say);
  }
  return { text: facts.length ? facts.join(" ") : repeats ? "I have told you where I stand on that." : "", facts };
}
