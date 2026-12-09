import { STORAGE_KEY } from './config.js';

function createSeedCases() {
  const at = (days) => new Date(Date.now() + days * 86_400_000).toISOString();
  return [
    {
      id: 'THA-026', title: 'Residence hot water outage', university: 'Mahlathi University', campus: 'East Campus',
      description: 'Hot water has been unavailable in Cedar Residence for three days. Several students are affected and the maintenance desk has not shared an update.',
      category: 'Accommodation', confidential: false, collective: true, participants: 18, status: 'Action Plan',
      createdAt: at(-5), owner: 'Campus Facilities · Residence Maintenance', deadline: at(2),
      updates: [
        { type: 'Submitted', text: 'Concern submitted by a student.', at: at(-5), by: 'Student' },
        { type: 'Classified', text: 'Suggested category confirmed: Accommodation.', at: at(-5), by: 'Student' },
        { type: 'Assigned', text: 'Assigned to Campus Facilities · Residence Maintenance.', at: at(-4), by: 'University management' },
        { type: 'Under Review', text: 'Facilities is inspecting the residence hot-water system.', at: at(-3), by: 'University management' },
        { type: 'Action Plan', text: 'Inspect the boiler, source parts and post a residence update.', at: at(-2), by: 'University management' },
      ],
      messages: [{ by: 'University management', text: 'The maintenance team has completed an initial inspection. We will share the repair schedule by Friday.', at: at(-2) }],
      plan: { owner: 'Residence Maintenance Lead', due: at(2), steps: ['Inspect the boiler and confirm the fault', 'Source replacement parts', 'Post an update to affected residents'] },
      recommendation: '', resolution: null, notifications: [],
    },
    {
      id: 'THA-024', title: 'Delayed financial aid allowance', university: 'Mahlathi University', campus: 'Central',
      description: 'A group of students have not received their monthly allowance and cannot cover transport to campus.',
      category: 'Funding and financial aid', confidential: false, collective: true, participants: 32, status: 'Awaiting Student Feedback',
      createdAt: at(-9), owner: 'Student Funding Office', deadline: at(-1),
      updates: [
        { type: 'Submitted', text: 'Collective concern submitted.', at: at(-9), by: 'Student' },
        { type: 'Classified', text: 'Suggested category confirmed: Funding and financial aid.', at: at(-9), by: 'Student' },
        { type: 'Assigned', text: 'Assigned to Student Funding Office.', at: at(-8), by: 'University management' },
        { type: 'Under Review', text: 'Office reviewed the affected allowance batch.', at: at(-6), by: 'University management' },
        { type: 'Action Plan', text: 'Reconcile the batch and update affected students.', at: at(-4), by: 'University management' },
        { type: 'Awaiting Student Feedback', text: 'The office reports that the delayed batch has been released. Students are asked to confirm receipt.', at: at(-2), by: 'University management' },
      ],
      messages: [{ by: 'University management', text: 'The delayed batch was released on Tuesday. Please let us know whether the allowance reached your account.', at: at(-2) }],
      plan: { owner: 'Funding Operations Manager', due: at(-2), steps: ['Reconcile affected accounts', 'Release confirmed payments', 'Notify students and review exceptions'] },
      recommendation: '', resolution: null, notifications: [],
    },
    {
      id: 'THA-021', title: 'Library study space closes early', university: 'Mahlathi University', campus: 'North Campus',
      description: 'The library closes at 18:00 during assessment weeks, leaving students with limited evening study space.',
      category: 'Campus services and infrastructure', confidential: false, collective: true, participants: 11, status: 'Under Review',
      createdAt: at(-2), owner: 'Library Services', deadline: at(4),
      updates: [
        { type: 'Submitted', text: 'Concern submitted by a student.', at: at(-2), by: 'Student' },
        { type: 'Classified', text: 'Suggested category confirmed: Campus services and infrastructure.', at: at(-2), by: 'Student' },
        { type: 'Assigned', text: 'Assigned to Library Services.', at: at(-1), by: 'University management' },
        { type: 'Under Review', text: 'Library Services is reviewing staffing and access options.', at: at(0), by: 'University management' },
      ],
      messages: [], plan: null, recommendation: '', resolution: null, notifications: [],
    },
    {
      id: 'THA-019', title: 'Private request for wellbeing support', university: 'Mahlathi University', campus: 'West Campus',
      description: 'I would like to ask for a confidential conversation about access to wellbeing support.',
      category: 'Safety and wellbeing', confidential: true, collective: false, participants: 1, status: 'Assigned',
      createdAt: at(-1), owner: 'Student Wellbeing Service', deadline: at(3),
      updates: [
        { type: 'Submitted', text: 'Confidential concern submitted.', at: at(-1), by: 'Student' },
        { type: 'Classified', text: 'Suggested category confirmed: Safety and wellbeing.', at: at(-1), by: 'Student' },
        { type: 'Assigned', text: 'Routed to Student Wellbeing Service.', at: at(0), by: 'University management' },
      ],
      messages: [], plan: null, recommendation: '', resolution: null, notifications: [],
    },
  ];
}

export function createDemoCases() {
  return createSeedCases();
}

export function loadCases() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch {
    // A malformed local demo snapshot falls back to the supplied synthetic examples.
  }
  const cases = createSeedCases();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  return cases;
}

export function saveCases(cases) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  window.dispatchEvent(new Event('tharollo-update'));
}
