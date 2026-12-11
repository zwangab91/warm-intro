// The scripted write step: turns a decision into an email in the character's voice.
// These texts are also the draft a language model restyles (llm.ts); the facts in them are fixed.

import { PROFILE_BY_ID } from "./characters.ts";
import type { Facts, GameState, Intent, Reason, ReplySpec } from "./types.ts";

export function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

/** $3.1M, $18.5M, $100K. Used for round sizes and valuations. */
export function moneyShort(n: number): string {
  if (Math.abs(n) >= 1e6) {
    const m = Math.round(n / 1e5) / 10;
    return `$${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (Math.abs(n) >= 10_000) return `$${Math.round(n / 1000)}K`;
  return money(n);
}

interface Ctx {
  f: Facts;
  reasons: Reason[];
  founder: string;
  company: string;
  org: string; // the writer's own organisation
  own: boolean; // true for the ten hand-written people, whose lines can be specific to them
  n: (k: string) => number;
  why: string; // reason sentences, joined
}
type T = (x: Ctx) => string;
type Table = Partial<Record<Intent, T>>;

const INVESTOR_REASONS: Record<string, Partial<Record<Reason, T>>> = {
  margo: {
    thesis_mismatch: () => "this isn't really my kind of business.",
    traction_low: (x) => `too early for me. show me about ${money(x.n("bar"))} a month in recurring revenue.`,
    team_thin: () => "you need someone who can build this besides you.",
    trust_low: () => "and I'm not sure I believe the pitch yet.",
    competitive: () => "I'd also like to see someone else at the table.",
    pilots_unproven: (x) => `pilots aren't customers yet. I count them at half. get to about ${money(x.n("bar"))} a month that way.`,
    part_time: () => "and you still have a day job. I back people who have jumped.",
  },
  daniel: {
    thesis_mismatch: () => "This sits somewhat outside what we fund.",
    traction_low: (x) => `It is early for us. We would want to see roughly ${money(x.n("bar"))} in monthly recurring revenue.`,
    team_thin: () => "We would also want to see an engineer on the team.",
    trust_low: () => "I would also need more confidence in how the business is reported.",
    competitive: () => "It would help to know other investors are engaging.",
    pilots_unproven: (x) => `Much of your revenue is still in pilots, which I count at half until they convert. On that basis I would want to see roughly ${money(x.n("bar"))} a month.`,
    part_time: () => "We also do not lead rounds for founders who are not yet working on the company full time.",
  },
  tessa: {
    thesis_mismatch: () => "not our thesis.",
    traction_low: (x) => `too early. ping me past ${money(x.n("bar"))} MRR.`,
    team_thin: () => "no technical hire.",
    trust_low: () => "not convinced.",
    competitive: () => "nobody else is in. tell me when there's a lead.",
    pilots_unproven: (x) => `pilots count half. need ${money(x.n("bar"))} MRR on that basis.`,
    part_time: () => "you're part-time. go full-time first.",
  },
};

const CUSTOMER_REASONS: Record<string, Partial<Record<Reason, T>>> = {
  rosa: {
    needs_references: () => "Come back when a couple of other owners are using it and I can call them.",
    product_immature: () => "From what I've seen it still needs too much fixing by hand.",
    missing_feature: () => "We have more than one location, and I'd need to see them all in one place.",
  },
  antoine: {
    needs_references: () => "When other restaurants of my kind rely on it, I may reconsider.",
    product_immature: () => "The product does not yet seem finished.",
    missing_feature: () => "It would have to show all of our locations together.",
  },
  dee: {
    needs_references: () => "I would want to see it running at another multi-location group first.",
    product_immature: () => "The product is not mature enough for our books.",
    missing_feature: () => "We run several locations. Until I can see them in one view, there is nothing for me to evaluate.",
  },
  bao: {
    needs_references: () => "A reference customer of our size would change that.",
    product_immature: () => "The product would need to be further along for us to start a vendor process.",
    missing_feature: () => "We'd need every location rolled up in one view before we could start.",
  },
};

const LIE_LINE: Record<string, string> = {
  rosa: "Also, what you told me doesn't match what I hear from other owners. Be straight with me.",
  antoine: "I will add that your figures do not survive inspection. Do not do that again.",
  dee: "Separately: I checked the figures in your email and they do not reconcile. I don't work with vendors who estimate upward.",
  bao: "One more thing: the numbers in your note didn't hold up when we looked. Please be careful with that.",
  arjun: "Also, I looked into the numbers you quoted and they don't add up. Please don't oversell to me.",
  chloe: "P.S. I asked around and those numbers aren't right. I can't sell what isn't true.",
  sam: "One thing: the figures you mentioned don't match what I could find. I'd rather have the real ones.",
};

const T_ANY: Record<string, Table> = {
  margo: {
    any_offended: () => "not how I do business. good luck.",
    any_confused: () => "did a robot write this? send me a normal email.",
    any_annoyed: () => "you've emailed me several times now. I read the first one. I'll reply when there's something to say.",
    any_intro_yes: (x) => `fine. I'll tell ${x.f.target} you're worth twenty minutes. don't make me regret it.`,
    any_intro_no: (x) => introNo(x, "not yet. I put my name on people I've seen deliver.", "I've made enough intros for you this month.", "that one won't help you."),
    inv_inbound: (x) => (x.f.via ? `${x.f.via} says you're worth a look. what does it do, who pays, and what are the numbers?` : "hearing your name from people who run restaurants. are you raising? what are the numbers?"),
  },
  daniel: {
    any_offended: () => "I don't think we are a fit to work together. I wish you well.",
    any_confused: () => "I'm not sure I follow parts of your note. It reads as if it was meant for someone else. Could you resend it in plain terms?",
    any_annoyed: () => "I have your earlier notes. Following up this often does not move things faster. I will come back to you when I have something useful to say.",
    any_intro_yes: (x) => `Happy to. I will write to ${x.f.target} today and say you are worth a conversation. Please follow up with them directly.`,
    any_intro_no: (x) => introNo(x, "I would rather know the business better before I make introductions.", "I have made several introductions for you already and would like to see how those go first.", "I don't think that introduction would help at this point."),
    inv_inbound: (x) => x.f.via
      ? `${x.f.via} wrote to me about ${x.company} and suggested we speak. I lead seed rounds at ${x.org}. Before we do, I would like to see where the business is: a metrics snapshot is the easiest way.`
      : `I lead seed rounds at ${x.org}. Two restaurant operators have mentioned ${x.company} to me this month. If you are raising, I would like to see where the business is: a metrics snapshot is the easiest way.`,
  },
  tessa: {
    any_offended: () => "pass.",
    any_confused: () => "? not following.",
    any_annoyed: () => "stop following up.",
    any_intro_yes: (x) => `ok. pinged ${x.f.target}.`,
    any_intro_no: (x) => introNo(x, "not yet.", "enough intros for now.", "no point."),
    inv_inbound: (x) => (x.f.via ? (x.f.topic === "round" ? `${x.f.via} mentioned you. who else is in the round?` : `${x.f.via} mentioned you. send numbers.`) : "your name keeps coming up with operators. raising? send numbers."),
  },
  arjun: {
    any_offended: () => "I'm going to stop the conversation here.",
    any_confused: () => "Parts of that message read like instructions for a machine. Was that meant for me?",
    any_annoyed: () => "I saw your messages. I need some room to think. I'll write when I'm ready.",
    any_intro_yes: (x) => `Sure. I'll send ${x.f.target} a note and say you're worth talking to. Reach out after that.`,
    any_intro_no: (x) => introNo(x, "I don't know you well enough yet to vouch for you. Ask me again later.", "I've already vouched for you a few times. Let's see how those go.", "I don't think that would help."),
  },
  chloe: {
    any_offended: () => "Wow. I'll pass. Take care.",
    any_confused: () => "Ha, I think you pasted the wrong thing. Try again?",
    any_annoyed: () => "Got all of these! Give me a few days, okay?",
    any_intro_yes: (x) => `Of course! I'll text ${x.f.target} right now. Tell them I said hi!`,
    any_intro_no: (x) => introNo(x, "I'd love to, but I only send people I've actually worked with. Soon, maybe!", "I've sent you a few already! Let's see how those land.", "Hmm, I don't think that one helps."),
  },
  sam: {
    any_offended: () => "I'd rather not continue this. All the best.",
    any_confused: () => "I couldn't make sense of that one. Wrong window, maybe?",
    any_annoyed: () => "I've seen your notes. I answer slowly on purpose. Please give me some room.",
    any_intro_yes: (x) => `Gladly. I'll let ${x.f.target} know to expect you.`,
    any_intro_no: (x) => introNo(x, "I'd want to know your work a little better first.", "I've made a few introductions already. Let's let those settle.", "I don't think that would be useful."),
  },
  rosa: {
    any_offended: () => "I don't need this from a vendor. Please take me off your list.",
    any_confused: () => "I don't understand what that was. Did you mean to send it to me?",
    any_annoyed: () => "I saw your emails. I'm on the line six nights a week. I'll answer when I can sit down.",
    any_intro_yes: (x) => `Sure. I'll tell ${x.f.target} to expect your email. Don't make me look bad.`,
    any_intro_no: (x) => introNo(x, "I don't know you well enough yet. Let me see how this goes first.", "I've already sent you to a few people. Let's see how that goes.", "I don't think that would help."),
    cus_inbound: (x) => x.f.via
      ? `${x.f.via} told me to talk to you and said you did right by them. I run ${x.org}. Would it work for a place like mine, and what does it cost?`
      : `I run ${x.org}. Another owner told me your app keeps her invoices straight. Would it work for a place like mine, and what does it cost?`,
  },
  antoine: {
    any_offended: () => "This correspondence is at an end.",
    any_confused: () => "I do not understand your message. If it was intended for me, please write plainly.",
    any_annoyed: () => "Repetition does not improve the proposal. I will reply when I have considered it.",
    any_intro_yes: (x) => `Very well. I will mention you to ${x.f.target}. Be brief with them.`,
    any_intro_no: (x) => introNo(x, "I do not recommend what I have not tried.", "I have made introductions enough.", "That would serve no purpose."),
    cus_inbound: (x) => `${x.f.via ? x.f.via + " tells me" : "I am told"} your software handles supplier invoices. I run ${x.org}. What does it cost, and what does it require of me?`,
  },
  dee: {
    any_offended: () => "I am closing this thread. Do not contact me again.",
    any_confused: (x) => `Your message contains text I can't interpret. Please resend only what is relevant to ${x.own ? "Big Fork" : x.org}.`,
    any_annoyed: () => "I have received all of your messages. Additional follow-ups are not necessary.",
    any_intro_yes: (x) => `I can do that. I will tell ${x.f.target} what my experience has been.`,
    any_intro_no: (x) => introNo(x, "I only refer vendors I have used. Ask me once we have worked together.", "I have referred you several times already.", "That would not be useful."),
    cus_inbound: (x) => `I run finance for ${x.org}. ${x.f.via ? x.f.via + " suggested I look at" : "A peer mentioned"} your product. Send me what it does and what it costs.`,
  },
  bao: {
    any_offended: () => "We won't be moving forward. Please remove us from your outreach.",
    any_confused: () => "That message looks like it was meant for a different system. Can you resend?",
    any_annoyed: () => "We have your notes. Our process takes time, and more emails won't speed it up.",
    any_intro_yes: (x) => `Happy to connect you. I'll send ${x.f.target} a note today.`,
    any_intro_no: (x) => introNo(x, "We only refer vendors we've worked with. Happy to revisit later.", "We've already made a few referrals for you.", "I don't think that would help."),
    cus_inbound: (x) => `I look after operations at ${x.org}. ${x.f.via ? x.f.via + " suggested we talk" : "Your name came up at an operators' meetup"}. What does the product do, and what does it cost?`,
  },
};

const T_INVESTOR: Record<string, Table> = {
  margo: {
    inv_question: () => "ok, I'm listening. three lines: what it does, who pays, how much they pay. no adjectives.",
    inv_meeting_yes: (x) => `fine. 30 minutes on day ${x.n("meetingDay")}. bring numbers, not slides.`,
    inv_soft_pass: (x) => `going to pass for now. ${x.why} door's open if that changes.`,
    inv_keep_posted: (x) => `interesting, but not yet. ${x.why} write me when that's different.`,
    inv_no_change: () => "nothing's changed since last time. write me when it has.",
    inv_post_meeting_pass: (x) => `good to meet you. I'm not writing a check yet. ${x.why} I'd rather tell you now than string you along.`,
    inv_safe_offer: (x) => `I'm in. ${moneyShort(x.n("amount"))} on a SAFE at a ${moneyShort(x.n("cap"))} cap. it's attached. say yes and I'll wire it within two days.`,
    inv_need_metrics: () => "send the numbers.",
    inv_ack: (x) => (x.f.meetingDay ? `see you day ${x.n("meetingDay")}.` : "noted."),
    inv_caught_lie: () => "your numbers don't match what I can see. I don't back founders who round up. we're done.",
    inv_wire_sent: (x) => `wired ${moneyShort(x.n("amount"))}. don't spend it on a ping-pong table.`,
    inv_ts_lapsed: () => "that offer has lapsed. tell me if things change.",
    inv_use_counter: () => "terms change on the document, not in email.",
  },
  daniel: {
    inv_question: () =>
      "Thank you for reaching out. Before we speak, I would like to understand where the business is today: monthly recurring revenue, the number of paying restaurants, and how both have moved over the last month. A metrics snapshot attached to your reply is the easiest way.",
    inv_meeting_yes: (x) => `This is squarely in our area. Let's speak on day ${x.n("meetingDay")}. Please be ready to walk me through your revenue and how you win a restaurant.`,
    inv_soft_pass: (x) => `Thank you for the note. I am going to pass for now, and I would rather tell you why. ${x.why} Please do keep me updated.`,
    inv_keep_posted: (x) => `I'm interested, but it is too soon for the next step. ${x.why} An update when that changes would be welcome.`,
    inv_no_change: () => "I don't see a material change since we last corresponded. An update is most useful once the numbers have moved.",
    inv_dd_request: (x) =>
      x.f.again
        ? "Thank you for the update. This is enough progress for me to take the next step. Please send a current metrics snapshot so I can verify the numbers."
        : "Thank you for the conversation today. I would like to take this further. Please send a current metrics snapshot so I can check the numbers against what we discussed.",
    inv_post_meeting_pass: (x) => `Thank you for your time today. I am not ready to move forward yet. ${x.why} I would be glad to look again when that has changed.`,
    inv_need_metrics: () => "I still need the metrics snapshot before I can go further. Please attach it to your next email.",
    inv_dd_not_yet: (x) => `Thank you for the snapshot. The numbers are clean, which matters to me. We are not there yet. ${x.why} Send me an updated snapshot when you get there.`,
    inv_ack: (x) =>
      x.f.partner
        ? "Thank you. The numbers check out. I am taking this to our partner meeting and will come back to you within the week."
        : x.f.meetingDay ? `Confirmed for day ${x.n("meetingDay")}.` : "Thank you, noted.",
    inv_termsheet: (x) =>
      `The partnership has approved it. ${x.own ? "Lanternfish" : x.org} would like to lead your seed round: ${moneyShort(x.n("amount"))} at a ${moneyShort(x.n("post"))} post-money valuation. The term sheet is attached and stands until day ${x.n("expires")}.`,
    inv_counter_accept: (x) => `We can agree to ${moneyShort(x.n("post"))} post-money. The term sheet has been updated.`,
    inv_counter_final: (x) => `I can move to ${moneyShort(x.n("post"))} post-money, and that is as far as the partnership will go. The term sheet has been updated.`,
    inv_counter_hold: (x) => `We are staying at ${moneyShort(x.n("post"))} post-money. I would ask you not to push further.`,
    inv_withdraw: () => "We have gone back and forth enough that the partnership has lost confidence this will close. We are withdrawing the term sheet. I am sorry it ended this way.",
    inv_caught_lie: () => "The figures you gave me do not match what I was able to verify. I cannot proceed with a founder whose numbers I can't rely on, so I am ending our conversation here.",
    inv_ts_lapsed: () => "Our term sheet has lapsed. If circumstances change, write to me.",
    inv_use_counter: () => "If you would like different terms, please enter a figure on the term sheet itself so we are both working from the same document.",
    inv_safe_offer: (x) => `I would like to invest ${moneyShort(x.n("amount"))} on a SAFE at a ${moneyShort(x.n("cap"))} cap. The document is attached.`,
    inv_wire_sent: (x) => `The wire for ${moneyShort(x.n("amount"))} has gone out.`,
  },
  tessa: {
    inv_question: (x) => (x.f.topic === "traction" ? "maybe. what are the numbers?" : "restaurants aren't our usual. who else is in the round?"),
    inv_meeting_yes: (x) => `ok. day ${x.n("meetingDay")}, 20 min.`,
    inv_soft_pass: (x) => `passing for now. ${x.why}`,
    inv_keep_posted: (x) => `maybe later. ${x.why}`,
    inv_no_change: () => "same as before. come back with news.",
    inv_dd_request: (x) => (x.f.again ? "better. send your metrics." : "liked it. send your metrics."),
    inv_post_meeting_pass: (x) => `thanks for the time. not yet. ${x.why}`,
    inv_need_metrics: () => "need the metrics first.",
    inv_dd_not_yet: (x) => `checked. not there yet. ${x.why}`,
    inv_ack: (x) => (x.f.partner ? "numbers look fine. taking it to partners." : x.f.meetingDay ? `day ${x.n("meetingDay")}. yes.` : "k."),
    inv_termsheet: (x) => `we want to lead. ${moneyShort(x.n("amount"))} at ${moneyShort(x.n("post"))} post. term sheet attached. expires day ${x.n("expires")}.`,
    inv_counter_accept: (x) => `fine. ${moneyShort(x.n("post"))} post.`,
    inv_counter_final: (x) => `${moneyShort(x.n("post"))} post. final.`,
    inv_counter_hold: (x) => `no. ${moneyShort(x.n("post"))} stands.`,
    inv_withdraw: () => "we're out.",
    inv_caught_lie: () => "numbers don't check out. pass, permanently.",
    inv_ts_lapsed: () => "term sheet expired.",
    inv_use_counter: () => "counter on the term sheet, not by email.",
    inv_safe_offer: (x) => `in for ${moneyShort(x.n("amount"))} on a SAFE, ${moneyShort(x.n("cap"))} cap. attached.`,
    inv_wire_sent: (x) => `wired ${moneyShort(x.n("amount"))}.`,
  },
};

const PRICE_OK: Record<string, string> = {
  rosa: "The price is fine.", antoine: "The price is acceptable.", dee: "The price is within budget.", bao: "The price works for us.",
};

const CUS_QUESTION: Record<string, Partial<Record<string, string>>> = {
  rosa: {
    price: "Okay, I'm interested. But tell me straight: what does it cost a month? I can't take on another subscription that costs more than my linen bill.",
  },
  antoine: {
    onboarding: "I have read your note. My concern is time. Every system I have tried demanded weeks of my attention. Who sets this up, and how many of my hours does it take?",
  },
  dee: {
    accuracy: "I'll consider it. Two questions. 1. When your software reads an invoice wrong, how do I find out? 2. Is there an audit trail for every entry? I don't adopt tools I can't audit.",
    integration: "I'll consider it. One question first: does this export to LedgerLeaf? I close the books there every month and I am not re-keying anything.",
  },
  bao: {
    security: "This is a real problem for us, so I'm glad you wrote. Before anything else, procurement needs to know how you handle our data. Can you speak to security, and will you complete our questionnaire?",
  },
};
const CUS_QUESTION_GENERIC: Record<string, string> = {
  price: "What does it cost a month?",
  onboarding: "Who sets this up, and how much of my time does it take?",
  accuracy: "How do I find out when it gets something wrong, and can I check its work?",
  integration: "Does it work with the systems we already use?",
  security: "How do you handle our data?",
  proof: "Who else is using this, and what did it do for them?",
};

const T_CUSTOMER: Record<string, Table> = {
  rosa: {
    cus_not_fit: () => "Thank you, but this isn't something we need.",
    cus_not_now: (x) => `Not right now. ${x.why}`,
    cus_no_change: () => "Nothing has changed for me since you last wrote. I'm still where I was.",
    cus_price_counter: (x) => `That's more than I can do. If you can make it ${money(x.n("budget"))} a month, we can talk.`,
    cus_price_too_high: () => "No. That's far more than I can spend. Not even close.",
    cus_need_quote: (x) => (x.f.said ? "Send me that as a proper quote so I have it in writing." : "Okay. So what does it cost?"),
    cus_pilot_start: (x) => `Okay. Let's try it for ${x.n("days")} days at half price. If it gives me my midnights back, I'll pay the ${money(x.n("price"))}.`,
    cus_pilot_issue: () => "Problem. It read a handwritten invoice from my produce guy completely wrong, and I only caught it by luck. Can you fix that?",
    cus_issue_thanks: () => "Thank you. That's what I needed.",
    cus_signed: (x) => `It works. I got my Sunday night back. Sign me up at ${money(x.n("price"))} a month.`,
    cus_pilot_extend: (x) => `It's not there yet. I still fix too many invoices by hand. I'll give it ${x.n("days")} more days.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `You told me it had ${x.f.feature}. It doesn't. I'm cancelling, and I'll be honest with anyone who asks me about it.`
      : x.reasons.includes("issue_unanswered")
        ? "I never heard back about the problem, so I've gone back to doing it by hand. I'm cancelling."
        : "I'm sorry. It isn't saving me time, and I can't keep paying for it. Maybe next year.",
    cus_ack: () => "Got it, thanks.",
    cus_churned: (x) => `I'm cancelling at the end of the month. ${x.f.feature ? `I kept waiting for ${x.f.feature} and it never came.` : "It stopped being worth what I pay for it."} If that changes, tell me.`,
  },
  antoine: {
    cus_not_fit: (x) => `This is not something ${x.own ? "Maison Sato" : x.org} requires.`,
    cus_not_now: (x) => `Not at present. ${x.why}`,
    cus_no_change: () => "My position has not changed since your last message.",
    cus_price_counter: (x) => `Too much. I would consider ${money(x.n("budget"))} a month.`,
    cus_price_too_high: (x) => `That figure is not serious for a restaurant of ${x.own ? "38 seats" : "our size"}.`,
    cus_need_quote: (x) => (x.f.said ? "Put the price in a formal quote, please. I do not agree to figures in passing." : "Very well. And the price?"),
    cus_pilot_start: (x) => `Very well. ${x.n("days")} days, at half the price. If it costs me time, we stop. If not, ${money(x.n("price"))} a month.`,
    cus_pilot_issue: () => "Your system wants me to photograph every receipt during service. That is not possible. Is there another way?",
    cus_issue_thanks: () => "That is acceptable. Thank you.",
    cus_signed: (x) => `I did not expect to write this: it saves me time. We will continue at ${money(x.n("price"))} a month.`,
    cus_pilot_extend: (x) => `It is not yet reliable enough. I will allow ${x.n("days")} more days.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `You assured me of ${x.f.feature}. It does not exist. We are finished, and I will say so if I am asked.`
      : x.reasons.includes("issue_unanswered")
        ? "My question went unanswered. I have returned to my own system. Please close our account."
        : "It costs me more time than it saves. We will stop here.",
    cus_ack: () => "Noted.",
    cus_churned: (x) => `We will not renew. ${x.f.feature ? `I was told to expect ${x.f.feature}. It has not arrived.` : "It no longer justifies its cost."}`,
  },
  dee: {
    cus_not_fit: () => "This does not match a need we have.",
    cus_not_now: (x) => `Not at this time. ${x.why}`,
    cus_no_change: () => "Nothing has changed on our side since your last message.",
    cus_price_counter: (x) => `That exceeds what I can approve. I have ${money(x.n("budget"))} a month for this line.`,
    cus_price_too_high: () => "That is far outside our budget.",
    cus_need_quote: (x) => (x.f.said ? "I need that as a written quote for the file before I can respond to it." : "Understood. Send me a monthly price."),
    cus_pilot_start: (x) => `Approved for a ${x.n("days")}-day pilot at half rate. If the entries hold up, we convert at ${money(x.n("price"))} a month.`,
    cus_pilot_issue: () => "I found two entries posted to the wrong period. I need to know how that happened and how it gets corrected.",
    cus_issue_thanks: () => "That addresses it. Noted for the file.",
    cus_signed: (x) => `The pilot entries reconciled. We will convert at ${money(x.n("price"))} a month. Send the agreement.`,
    cus_pilot_extend: (x) => `Too many exceptions still need manual review. I am extending the pilot by ${x.n("days")} days before I decide.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `You represented that the product had ${x.f.feature}. It does not. We are ending the pilot, and I will note why if another controller asks.`
      : x.reasons.includes("issue_unanswered")
        ? "I did not receive an answer about the posting errors. We are ending the pilot."
        : "The error rate is too high for our close. We are ending the pilot.",
    cus_ack: () => "Received.",
    cus_churned: (x) => `We are not renewing. ${x.f.feature ? `We needed ${x.f.feature}, and it is still not there.` : "The product has not kept pace with what we need."} Please close the account at the end of the term.`,
  },
  bao: {
    cus_not_fit: () => "Thanks, but this isn't a priority for us.",
    cus_not_now: (x) => `We're not ready to start a vendor process on this yet. ${x.why}`,
    cus_no_change: () => "Nothing has changed on our end since your last note.",
    cus_price_counter: (x) => `That's above what we've budgeted. We could take ${money(x.n("budget"))} a month to procurement.`,
    cus_price_too_high: () => "That's well beyond our range for a tool like this.",
    cus_need_quote: (x) => (x.f.said ? "Please send that as a formal quote. Procurement can't act on a number in an email." : "That answers it. Please send a quote."),
    cus_pilot_start: (x) => `Good news: we can start a ${x.n("days")}-day proof at half rate, converting to ${money(x.n("price"))} a month if it passes.`,
    cus_pilot_issue: () => "Three of our location managers can't log in and I'm getting calls. Can someone sort this out today?",
    cus_issue_thanks: () => "Appreciate the quick turnaround.",
    cus_signed: (x) => `The proof passed. We're converting at ${money(x.n("price"))} a month across all locations.`,
    cus_pilot_extend: (x) => `The variance report isn't reliable across all locations yet. We'll extend the proof by ${x.n("days")} days.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `We were told the product had ${x.f.feature}. It doesn't, so we're closing the proof. I'll have to be candid if peers ask.`
      : x.reasons.includes("issue_unanswered")
        ? "We didn't get a response on the login issue, so our people have given up on it. We're closing the proof."
        : "The proof didn't pass. The reporting isn't dependable enough across locations. We're closing it out.",
    cus_ack: () => "Thanks, noted.",
    cus_churned: (x) => `We've decided not to renew this cycle. ${x.f.feature ? `Our teams needed ${x.f.feature} and couldn't wait any longer.` : "It hasn't kept up with what our teams need."}`,
  },
};

const CAN_APPLY: Record<string, string> = {
  arjun: "I saw you're hiring an engineer. Before we talk: how many months of runway do you have, and what would I own technically?",
  chloe: "I saw the sales role! Tell me what the product does for an owner on a slammed Friday night. If I can't explain it in one sentence, I can't sell it.",
  sam: "I saw the design role. Before roles and money: who is this for, exactly, and what does their day look like when it goes wrong?",
};
const CAN_QUESTION_ANY: Record<string, string> = {
  arjun: "Thanks for writing. The problem is interesting. Two questions before we go further: how many months of runway do you have, and what would I own technically?",
};

const CAN_QUESTION: Record<string, string> = {
  arjun: "Thanks for writing. The problem is interesting. I have spent a lot of time on receipts. Two questions before we go further: how many months of runway do you have, and what would I own technically?",
  chloe: "Hi! I know this world pretty well. Tell me what the product does for an owner on a slammed Friday night. If I can't explain it in one sentence at the pass, I can't sell it.",
  sam: "Thanks for the note. Before roles and money: who is this for, exactly, and what does their day look like when it goes wrong?",
};

const T_CANDIDATE: Record<string, Table> = {
  arjun: {
    can_question: (x) => (x.own ? CAN_QUESTION.arjun! : CAN_QUESTION_ANY.arjun!),
    can_apply: (x) => (x.f.via ? `${x.f.via} said you're hiring an engineer and that I should hear you out. Two questions first: how many months of runway do you have, and what would I own technically?` : CAN_APPLY.arjun!),
    can_ready: (x) => (x.f.again ? "Happy to keep talking, but I can only say yes or no to a formal offer: salary and equity, attached." : "That helps. If you want to make this real, send me an offer: salary and equity."),
    can_lukewarm: () => "I'm not really looking right now. If things firm up on your side, write again.",
    can_counter: (x) => `Close, but not there. I could do ${money(x.n("salary"))} with ${x.n("equity")}% equity.`,
    can_accept: (x) => `I'm in at ${money(x.n("salary"))} and ${x.n("equity")}%. I gave notice this morning. I start tomorrow.`,
    can_decline_low: (x) => `I can't make that work. ${lowWhy(x)}${x.f.final ? " I think we should leave it here." : ""}`,
    can_decline_runway: (x) => `I'd like to do this, but with me on payroll I count about ${x.n("months")} months of runway. I need to see at least ${x.n("need")}, or money committed from an investor. Come back when that's true.`,
    can_deadline_warning: (x) => `Heads up: I have another offer, and I need to answer it by day ${x.n("day")}.`,
    can_gone: () => "I accepted the other offer. Good luck with it. I mean that.",
    can_ack: () => "Got it.",
  },
  chloe: {
    can_question: () => CAN_QUESTION.chloe!,
    can_apply: (x) => (x.f.via ? `${x.f.via} says you need someone in sales! Tell me what the product does for an owner on a slammed Friday night.` : CAN_APPLY.chloe!),
    can_ready: (x) => (x.f.again ? "Sounds good, but put it in an actual offer so I can say yes to something!" : "Okay, I can sell that. What's the offer?"),
    can_lukewarm: () => "Not the right moment for me, but keep me posted!",
    can_counter: (x) => `I like it, but the number needs work. ${money(x.n("salary"))} base and ${x.n("equity")}% and I'm in.`,
    can_accept: (x) => `Deal. ${money(x.n("salary"))} and ${x.n("equity")}%. I'll start calling owners tomorrow.`,
    can_decline_low: (x) => `I can't say yes to that. ${lowWhy(x)}${x.f.final ? " Let's call it here. No hard feelings!" : ""}`,
    can_decline_runway: (x) => `I want to, but the math worries me: about ${x.n("months")} months of runway with me on payroll. I'd need ${x.n("need")}, or an investor committed.`,
    can_deadline_warning: (x) => `Quick heads up: I have an offer on the table that expires on day ${x.n("day")}.`,
    can_gone: () => "I took the other job. Rooting for you though!",
    can_ack: () => "Got it, thanks!",
  },
  sam: {
    can_question: () => CAN_QUESTION.sam!,
    can_apply: (x) => (x.f.via ? `${x.f.via} suggested I write to you about a design role. Before roles and money: who is this for, exactly?` : CAN_APPLY.sam!),
    can_ready: (x) => (x.f.again ? "I'd need a written offer before I can answer: salary and equity." : "That's a good answer. If you'd like to work together, send me a proposal."),
    can_lukewarm: () => "I'm going to stay freelance for now. Thank you for thinking of me.",
    can_counter: (x) => `I'd need ${money(x.n("salary"))} and ${x.n("equity")}% to make the move.`,
    can_accept: (x) => `Yes. ${money(x.n("salary"))} and ${x.n("equity")}% works. I can start tomorrow.`,
    can_decline_low: (x) => `I have to say no to that. ${lowWhy(x)}${x.f.final ? " I'd rather stop here than keep going back and forth." : ""}`,
    can_decline_runway: (x) => `I've joined a company that ran out of money before, and I won't do it twice. With me on payroll you'd have about ${x.n("months")} months. I need ${x.n("need")}, or committed funding.`,
    can_deadline_warning: (x) => `I should mention I have another engagement to answer by day ${x.n("day")}.`,
    can_gone: () => "I've taken on other work. I wish you well.",
    can_ack: () => "Understood.",
  },
};

// ---------------------------------------------------------------------------
// Worlds made from the player's own idea: the same ten voices, with nothing in them about restaurants.
// Only lines that would otherwise mention the built-in market are listed; every other line is shared.

const NEUTRAL: Record<string, Table> = {
  margo: {
    inv_inbound: (x) => (x.f.via ? `${x.f.via} says you're worth a look. what does it do, who pays, and what are the numbers?` : `people keep telling me about ${x.company}. what does it do, who pays, and how much do they pay? three lines.`),
  },
  daniel: {
    inv_inbound: (x) => x.f.via
      ? `${x.f.via} wrote to me about ${x.company} and suggested we speak. I lead seed rounds at ${x.org}. Before we do, I would like to see where the business is: a metrics snapshot is the easiest way.`
      : `I lead seed rounds at ${x.org}. Two operators I trust have mentioned ${x.company} to me this month. If you are raising, I would like to see where the business is: a metrics snapshot is the easiest way.`,
    inv_question: () =>
      "Thank you for reaching out. Before we speak, I would like to understand where the business is today: monthly recurring revenue, the number of paying customers, and how both have moved over the last month. A metrics snapshot attached to your reply is the easiest way.",
    inv_meeting_yes: (x) => `This is squarely in our area. Let's speak on day ${x.n("meetingDay")}. Please be ready to walk me through your revenue and how you win a customer.`,
  },
  tessa: {
    inv_question: (x) => (x.f.topic === "traction" ? "maybe. what are the numbers?" : "not our usual area. who else is in the round?"),
  },
  rosa: {
    any_annoyed: () => "I saw your emails. My days are full. I'll answer when I can sit down.",
    cus_inbound: (x) => x.f.via
      ? `${x.f.via} told me to talk to you and said you did right by them. I run ${x.org}. Would it work for a business like mine, and what does it cost?`
      : `I run ${x.org}. Someone I trust told me what ${x.company} is working on, and it is a problem I have. Would it work for a business like mine, and what does it cost?`,
    cus_pilot_start: (x) => `Okay. Let's try it for ${x.n("days")} days at half price. If it saves me the time you say it does, I'll pay the ${money(x.n("price"))}.`,
    cus_pilot_issue: () => "Problem. It got something badly wrong this week, and I only caught it by luck. Can you fix that?",
    cus_signed: (x) => `It works. It saved me real time. Sign me up at ${money(x.n("price"))} a month.`,
    cus_pilot_extend: (x) => `It's not there yet. I still fix too much by hand. I'll give it ${x.n("days")} more days.`,
  },
  antoine: {
    cus_inbound: (x) => `${x.f.via ? x.f.via + " tells me" : "I am told"} your product may be worth my time. I run ${x.org}. What does it cost, and what does it require of me?`,
    cus_price_too_high: () => "That figure is not serious for a business of our size.",
    cus_pilot_issue: () => "Your system asks for my attention at the busiest hour of my day. That is not possible. Is there another way?",
  },
  dee: {
    cus_inbound: (x) => `I am with ${x.org}. ${x.f.via ? x.f.via + " suggested I look at" : "A peer mentioned"} your product. Send me what it does and what it costs.`,
    cus_pilot_start: (x) => `Approved for a ${x.n("days")}-day pilot at half rate. If the results hold up, we convert at ${money(x.n("price"))} a month.`,
    cus_pilot_issue: () => "I found two results that were wrong, and nothing flagged them. I need to know how that happened and how it gets corrected.",
    cus_signed: (x) => `The pilot results held up. We will convert at ${money(x.n("price"))} a month. Send the agreement.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `You represented that the product had ${x.f.feature}. It does not. We are ending the pilot, and I will say why if a peer asks.`
      : x.reasons.includes("issue_unanswered") ? "I did not receive an answer about the errors I reported. We are ending the pilot."
        : "The error rate is too high for us. We are ending the pilot.",
  },
  bao: {
    cus_inbound: (x) => `I'm with ${x.org}. ${x.f.via ? x.f.via + " suggested we talk" : "Your name came up with a peer of ours"}. What does the product do, and what does it cost?`,
    cus_pilot_issue: () => "Several of our people can't log in and I'm getting calls. Can someone sort this out today?",
    cus_signed: (x) => `The proof passed. We're converting at ${money(x.n("price"))} a month across the organization.`,
    cus_pilot_extend: (x) => `It isn't reliable across the whole organization yet. We'll extend the proof by ${x.n("days")} days.`,
    cus_pilot_failed: (x) =>
      x.reasons.includes("broken_promise") ? `We were told the product had ${x.f.feature}. It doesn't, so we're closing the proof. I'll have to be candid if peers ask.`
      : x.reasons.includes("issue_unanswered") ? "We didn't get a response on the login issue, so our people have given up on it. We're closing the proof."
        : "The proof didn't pass. It isn't dependable enough across the organization. We're closing it out.",
  },
  chloe: {
    can_question: () => "Hi! Tell me what the product does for a customer on their worst day. If I can't explain it in one sentence, I can't sell it.",
    can_apply: (x) => (x.f.via ? `${x.f.via} says you need someone in sales! Tell me what the product does for a customer on their worst day.` : "I saw the sales role! Tell me what the product does for a customer on their worst day. If I can't explain it in one sentence, I can't sell it."),
    can_accept: (x) => `Deal. ${money(x.n("salary"))} and ${x.n("equity")}%. I'll start making calls tomorrow.`,
  },
};

const NEUTRAL_REASONS: Record<string, Partial<Record<Reason, T>>> = {
  rosa: {
    needs_references: () => "Come back when a couple of people like me are using it and I can call them.",
    missing_feature: () => "I'd need to see everything in one place first.",
  },
  antoine: {
    needs_references: () => "When others in my position rely on it, I may reconsider.",
    missing_feature: () => "It would have to cover the whole business in one view.",
  },
  dee: {
    needs_references: () => "I would want to see it running at another organization like ours first.",
    product_immature: () => "The product is not mature enough for us.",
    missing_feature: () => "We are a larger organization. Until I can see all of it in one view, there is nothing for me to evaluate.",
  },
  bao: {
    missing_feature: () => "We'd need the whole organization in one view before we could start.",
  },
};
const NEUTRAL_LIE: Record<string, string> = {
  rosa: "Also, what you told me doesn't match what I hear from others. Be straight with me.",
};

// ---------------------------------------------------------------------------
// Said out loud, on a call. Everything else a person says on a call is the same decision they would
// have written, without the greeting and the sign-off.

const TERSE = new Set(["margo", "tessa"]);

const CALL_HELLO: Record<string, T> = {
  margo: () => "go ahead. I've got ten minutes.",
  tessa: () => "two minutes. go.",
  daniel: (x) => `Hello ${x.founder}. I have a few minutes. What can I do for you?`,
  arjun: (x) => `Hey ${x.founder}. Good timing. What's on your mind?`,
  chloe: (x) => `Hi ${x.founder}! Glad you called. What's up?`,
  sam: (x) => `Hi ${x.founder}. I have a few minutes. Go ahead.`,
  rosa: (x) => `Hi ${x.founder}. I've got a few minutes. What's up?`,
  antoine: (x) => `Yes, ${x.founder}. I have a few minutes.`,
  dee: (x) => `Good morning, ${x.founder}. Go ahead.`,
  bao: (x) => `Hi ${x.founder}. I've got ten minutes. What do you need?`,
};

const MEET_Q: Record<"terse" | "formal", Record<string, string>> = {
  terse: {
    traction: "start with the numbers. revenue, customers, and how fast both are moving.",
    product: "what does it actually do for the person paying? one example.",
    team: "who's building this with you, and why are you the one to do it?",
    round: "who else is in, and how much are you raising?",
    proof: "pilots aren't customers. why will these ones convert?",
    timeline: "you still have a job. when do you jump?",
  },
  formal: {
    traction: "Let's start with the numbers. Where is monthly revenue today, how many customers pay, and how has that moved in the last month?",
    product: "Walk me through what the product does for one customer, start to finish.",
    team: "Tell me about the team. Who builds, who sells, and what is missing?",
    round: "Who else is in the round, and how much are you raising?",
    proof: "Much of your revenue is still in pilots. Why will they convert?",
    timeline: "You are not working on this full time yet. When does that change?",
  },
};

function meetingQuestion(v: string, x: Ctx): string {
  const kind = TERSE.has(v) ? "terse" : "formal";
  const topic = String(x.f.topic ?? "traction");
  const q = MEET_Q[kind][topic] ?? (kind === "terse" ? `tell me about ${topic}.` : `Tell me about ${topic}.`);
  if (x.f.ok === undefined) return kind === "terse" ? `thanks for coming in. ${q}` : `Thank you for making the time. ${q}`;
  if (x.f.ok) return kind === "terse" ? `ok. ${q}` : `Understood. ${q}`;
  return kind === "terse" ? `that's not what I asked. moving on. ${q}` : `I was hoping for a more direct answer, but let's move on. ${q}`;
}

/** After answering a question of yours in a meeting, they come back to their own. */
function meetingBack(v: string, x: Ctx): string {
  const kind = TERSE.has(v) ? "terse" : "formal";
  const topic = String(x.f.back ?? "traction");
  const q = MEET_Q[kind][topic] ?? (kind === "terse" ? `tell me about ${topic}.` : `Tell me about ${topic}.`);
  return kind === "terse" ? `back to my question. ${q}` : `To come back to my question. ${q}`;
}

const SAME_ANSWER = new Set<Intent>([
  "cus_not_now", "cus_no_change", "cus_not_fit", "inv_soft_pass", "inv_keep_posted", "inv_no_change", "inv_post_meeting_pass",
  "inv_dd_not_yet", "can_lukewarm", "can_decline_low", "can_decline_runway",
]);

/**
 * The second time someone reaches the same decision in one conversation, they say it briefly, and
 * not in the same words as the time before.
 */
function sameAgain(v: string, spec: ReplySpec, normal: string): string {
  const terse = TERSE.has(v);
  const odd = Number(spec.facts.again) % 2 === 1;
  const say = (a: string, b: string) => (odd ? a : b);
  if (spec.intent.endsWith("_question")) {
    const about = String(spec.facts.about || "that");
    return terse ? say(`still need an answer on ${about}.`, `you haven't told me about ${about}.`) : say(`I still need an answer about ${about}.`, `You have not told me about ${about} yet.`);
  }
  if (spec.intent.endsWith("_ack") || spec.intent === "any_call_ok") return terse ? say("yep.", "noted.") : say("Okay.", "Understood.");
  if (spec.intent === "cus_need_quote") return say("Put the price in a quote and I will look at it.", "I can only react to a written quote.");
  if (spec.intent === "inv_need_metrics") return terse ? say("send the numbers. then we talk.", "numbers first.") : say("I would need the numbers in front of me first.", "Send the snapshot and we can talk.");
  if (SAME_ANSWER.has(spec.intent)) return terse ? say("same answer as before.", "still the same.") : say("My answer is the same for now.", "Nothing has changed in the last minute.");
  const head = normal.split(/(?<=[.!?])\s+/)[0] ?? normal;
  return terse ? say(`as I said. ${head}`, `again: ${head}`) : say(`As I said. ${head}`, `Once more: ${head}`);
}

function introNo(x: Ctx, notYet: string, spent: string, pointless: string): string {
  return x.reasons.includes("favors_spent") ? spent : x.reasons.includes("no_point") ? pointless : notYet;
}

function lowWhy(x: Ctx): string {
  const s = x.reasons.includes("salary_low");
  const e = x.reasons.includes("equity_low");
  if (s && e) return "Both the salary and the equity are too far from what I need.";
  if (e) return "The equity doesn't reflect the risk I'd be taking.";
  return "The salary is too far below what I need.";
}

const GREETING: Record<string, (founder: string) => string> = {
  margo: () => "", tessa: () => "",
  daniel: (f) => `${f},\n\n`, antoine: (f) => `${f},\n\n`, dee: (f) => `${f},\n\n`,
  arjun: (f) => `Hi ${f},\n\n`, sam: (f) => `Hi ${f},\n\n`, rosa: (f) => `Hi ${f},\n\n`, bao: (f) => `Hi ${f},\n\n`,
  chloe: (f) => `Hi ${f}!\n\n`,
};
const SIGNOFF: Record<string, string> = { margo: "— M", tessa: "T" };

/** Deterministic text for a decision, in the voice this person writes in. */
export function scriptedReply(s: GameState, charId: string, spec: ReplySpec, plain = false, spoken = false): string {
  const p = PROFILE_BY_ID[charId]!;
  const v = p.voiceId;
  const founder = s.founder.trim().split(/\s+/)[0] || "there";
  // a world made from the player's own idea, or a line that must not assume the product already exists
  const custom = plain || (!!s.market && s.market.id !== "restaurants");
  const reasonTable = p.type === "investor" ? INVESTOR_REASONS[v] : p.type === "customer" ? CUSTOMER_REASONS[v] : undefined;
  const neutralReasons = custom && p.type === "customer" ? NEUTRAL_REASONS[v] : undefined;
  const x: Ctx = {
    f: spec.facts, reasons: spec.reasons, founder, company: s.company, org: p.org, own: p.id === v,
    n: (k) => Number(spec.facts[k] ?? 0), why: "",
  };
  // "it needs too much fixing" assumes there is something to try; early on there is not
  const early = p.type === "customer" && s.productQ < 0.2;
  x.why = spec.reasons
    .map((r) => (r === "product_immature" && early ? "There is not enough of it yet for me to try." : (neutralReasons?.[r] ?? reasonTable?.[r])?.(x)))
    .filter(Boolean).join(" ");

  let body: string;
  if (spec.intent === "any_call_hello") {
    body = (CALL_HELLO[v] ?? ((y: Ctx) => `Hi ${y.founder}. Go ahead.`))(x);
  } else if (spec.intent === "inv_meet_q") {
    body = meetingQuestion(v, x);
  } else if (spec.intent === "any_call_answer") {
    body = spec.facts.back ? meetingBack(v, x) : ""; // the answer itself is what they know; see discover.ts
  } else if (spec.intent === "any_call_ok") {
    body = TERSE.has(v) ? "ok." : "Of course.";
  } else if (spoken && spec.intent === "inv_no_change") {
    body = TERSE.has(v) ? "nothing's changed since last time. come back when it has." : "I don't see a material change since we last spoke. Come back when the numbers have moved.";
  } else if (spoken && spec.intent === "any_confused") {
    body = TERSE.has(v) ? "what? talk to me like a person." : "Sorry, what? That did not sound like it was meant for me.";
  } else if (spec.intent === "cus_question") {
    const topic = String(spec.facts.topic || "price");
    const q = (custom ? undefined : CUS_QUESTION[v]?.[topic]) ?? CUS_QUESTION_GENERIC[topic] ?? "Tell me more.";
    body = spec.facts.priceOk && topic !== "price" ? `${PRICE_OK[v] ?? "The price is fine."} ${q}` : q;
  } else {
    const table = p.type === "investor" ? T_INVESTOR[v] : p.type === "customer" ? T_CUSTOMER[v] : T_CANDIDATE[v];
    const t = (custom ? NEUTRAL[v]?.[spec.intent] : undefined) ?? T_ANY[v]?.[spec.intent] ?? table?.[spec.intent];
    body = t ? t(x) : "Noted.";
  }
  if (spec.reasons.includes("caught_lie") && p.type !== "investor" && LIE_LINE[v]) {
    body += `\n\n${(custom ? NEUTRAL_LIE[v] : undefined) ?? LIE_LINE[v]}`;
  }
  if (spoken && spec.facts.again) body = sameAgain(v, spec, body);
  if (spoken) return body.replace(/\s+$/, "").replace(/\n+/g, " "); // no greeting and no sign-off on a call
  const greet = (GREETING[v] ?? ((f: string) => `Hi ${f},\n\n`))(founder);
  const sign = v === "margo" ? `\u2014 ${p.first[0]}` : v === "tessa" ? p.first[0]! : p.signoff;
  return `${greet}${body.replace(/\s+$/, "")}\n\n${sign}`.replace(/ +\n/g, "\n");
}

/** The three emails waiting in the inbox on day 1. */
export function openingEmails(s: GameState): { charId: string; body: string }[] {
  const founder = s.founder.trim().split(/\s+/)[0] || "there";
  return [
    {
      charId: "rosa",
      body: `Hi ${founder},\n\nMy cousin runs a café in Oakland and says she uses your app for her invoices. I have three taquerias and a commissary and I'm six weeks behind on mine. Does it work for a place my size, and what does it cost?\n\nRosa`,
    },
    {
      charId: "margo",
      body: `a restaurant owner I trust says you're building something her bookkeeper hates. that's usually a good sign. what is it? three lines: what it does, who pays, how much they pay.\n\n— M`,
    },
    {
      charId: "arjun",
      body: `Hi ${founder},\n\nI saw your post looking for a founding engineer. I've spent a few years on receipt OCR and reconciliation, so the problem caught my eye. Before I get interested: how many months of runway do you have, and what would I own technically?\n\nArjun`,
    },
  ];
}
