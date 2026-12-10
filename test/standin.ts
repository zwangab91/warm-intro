// A stand-in for Claude's answer to marketPrompt, used by tests and the balance report.
// It has the shape the prompt asks for. Real answers will vary; sanitizeMarket is what makes them safe to use.
export const STANDIN_ANSWER = {
  oneLiner: "fills cancelled appointments for dental clinics by texting patients on the waiting list",
  buyers: "dental clinics",
  small: {
    label: "Solo practice", roles: ["Dentist-owner", "Practice owner", "Office manager"],
    kinds: [
      { suffix: "Dental", what: "a one-dentist family practice" }, { suffix: "Family Dentistry", what: "a neighborhood family practice" },
      { suffix: "Smiles", what: "a children's dental office" }, { suffix: "Orthodontics", what: "a small orthodontics office" },
      { suffix: "Dental Studio", what: "a cosmetic dentistry studio" }, { suffix: "Dental Care", what: "a two-chair general practice" },
    ],
  },
  mid: { label: "Group practice", roles: ["Operations manager", "Regional manager", "Practice administrator"], suffixes: ["Dental Group", "Dental Partners", "Dental Associates", "Smile Centers"], unit: "clinics" },
  large: { label: "Dental chain", roles: ["COO", "VP of operations", "Director of patient access"], suffixes: ["Dental Brands", "Dental Network", "Dental Holdings", "Smile Corporation"], unit: "clinics" },
  pains: {
    small: {
      strong: ["Loses three or four chairs a week to late cancellations and fills none of them.", "Front desk spends every morning phoning a paper waiting list."],
      some: ["Fills about half of cancelled slots by calling regulars.", "Uses reminder texts but nothing that refills a slot."],
      none: ["Is booked solid for months and turns patients away."],
    },
    mid: {
      strong: ["Each clinic keeps its own waiting list in a notebook, and nobody sees the gaps across clinics.", "Hygienist chairs sit empty two hours a day on average."],
      some: ["Has a call center that backfills when it has time.", "Tracks cancellations in a spreadsheet each week."],
      none: ["Built its own scheduling tools in-house last year."],
    },
    large: {
      strong: ["Cannot tell which clinics lose the most chair time until the monthly report.", "Regional managers move patients between clinics by phone."],
      some: ["Has a patient-access team that handles rebooking centrally.", "Pilots a new reminder vendor in one region."],
      none: ["Signed an enterprise scheduling contract this year."],
    },
  },
  concerns: {
    price: "Counts every subscription against a thin margin.",
    onboarding: "Has no spare hours to train the front desk on anything new.",
    accuracy: "Will not let software text a patient the wrong time.",
    integration: "Everything has to sync with ChairSide, the practice system.",
    security: "Any vendor touching patient data has to pass a privacy review.",
  },
  tools: ["Books patients in ChairSide.", "Runs the schedule in OpenOperatory.", "Still keeps a paper appointment book."],
  features: {
    setup: { name: "Self-serve setup", blurb: "A front desk can connect the schedule and start in an afternoon.", ask: "setup without a call" },
    review: { name: "Approval queue", blurb: "Staff approve each offer before a patient is texted, and every text is logged.", ask: "approval before anything is sent" },
    export: { name: "Practice system sync", blurb: "Filled slots write straight back into the practice system.", ask: "sync with the practice system" },
    multi: { name: "Multi-clinic view", blurb: "One waiting list and one dashboard across every clinic.", ask: "a view across all clinics" },
    security: { name: "Privacy pack", blurb: "Access controls, audit logs and a signed patient-data agreement.", ask: "a signed patient-data agreement" },
  },
  interests: {
    strong: ["healthcare software", "vertical software", "small-business software", "practice management"],
    some: ["fintech", "marketplaces", "consumer health"],
    weak: ["crypto", "gaming", "developer tools", "climate"],
  },
  employers: ["ChairSide", "OpenOperatory", "Molar Labs", "Brightbite", "Recallwise", "Claimstack", "Tidewell Health", "Operatory One"],
};
