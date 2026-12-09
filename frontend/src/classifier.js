// Explainable baseline only. These keyword rules are not a trained AI model.
const RULES = [
  ['Funding and financial aid', /nsfas|allowance|bursary|funding|financial aid|stipend/],
  ['Fees and financial exclusion', /fee|tuition|debt|financial exclusion|blocked from registration|blocked registration/],
  ['Accommodation', /residen|housing|accommodation|water|hot water|room|boiler/],
  ['Registration', /registration|enrol|enrollment|enrolment/],
  ['Academic concerns', /lectur|mark|grade|exam|academic|timetable|supervisor/],
  ['Safety and wellbeing', /safety|harass|assault|wellbeing|counsell|mental health|support service/],
  ['Campus services and infrastructure', /library|wifi|internet|electricity|maintenance|toilet|transport|cleaning|infrastructure/],
];

export function suggestCategory(text) {
  const match = RULES.find(([, pattern]) => pattern.test(text.toLowerCase()));
  return match?.[0] ?? 'Other';
}
