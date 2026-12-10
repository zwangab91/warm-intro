// What can be built. Build time comes from the hours you do not spend on email and meetings,
// plus whatever your engineers add. Customers care about specific things on this list.

import { marketOf, type Market } from "./market.ts";
import type { FeatureId, Topic } from "./types.ts";

export interface Feature {
  name: string;
  cost: number; // build points
  blurb: string;
  topic: Topic | null; // the customer concern it settles
  ask: string; // how a customer would put it
}

export const FEATURES: Record<FeatureId, Feature> = {
  setup: { name: "Guided setup", cost: 10, topic: "onboarding", blurb: "A restaurant can get started without you in the room. Also helps small cafés sign up by themselves.", ask: "hands-off setup" },
  review: { name: "Review queue and audit trail", cost: 14, topic: "accuracy", blurb: "Anything the reader is unsure of waits for a person, and every entry traces back to its invoice.", ask: "an audit trail and a review step" },
  export: { name: "Accounting export", cost: 14, topic: "integration", blurb: "Entries flow into LedgerLeaf and similar ledgers, so nothing is keyed twice.", ask: "an accounting export" },
  multi: { name: "Multi-location roll-up", cost: 22, topic: null, blurb: "One view across locations. Groups and chains will not try the product without it.", ask: "a multi-location view" },
  security: { name: "Security pack", cost: 18, topic: "security", blurb: "Access controls, encryption and a completed security questionnaire.", ask: "a completed security review" },
};

/** A feature as this world names it. What it costs and which concern it settles never change. */
export function feat(s: { market: Market | null }, id: FeatureId): Feature {
  return { ...FEATURES[id], ...marketOf(s).features[id] };
}

/** Product quality gained per build point spent on polish. */
export const POLISH_PER_POINT = 0.0025;
export const BLOCKS_PER_DAY = 4;
