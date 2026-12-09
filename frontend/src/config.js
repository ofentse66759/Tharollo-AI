export const STORAGE_KEY = 'tharollo-demo-v1';

export const CATEGORIES = [
  'Funding and financial aid',
  'Fees and financial exclusion',
  'Accommodation',
  'Registration',
  'Academic concerns',
  'Campus services and infrastructure',
  'Safety and wellbeing',
  'Other',
];

export const STATUSES = [
  'Submitted',
  'Classified',
  'Assigned',
  'Under Review',
  'Action Plan',
  'Awaiting Student Feedback',
  'Resolved',
];

export const ROLE_INFO = {
  student: {
    name: 'Student view',
    copy: 'Raise a concern, follow its timeline and tell the institution whether it was resolved.',
    tabs: ['My concerns', 'Report a concern'],
  },
  src: {
    name: 'SRC representative',
    copy: 'Review non-confidential concerns and identify shared themes for possible engagement.',
    tabs: ['Shared concerns', 'Common categories'],
  },
  management: {
    name: 'University management',
    copy: 'Give each concern an owner, a deadline and a visible institutional response.',
    tabs: ['Case queue', 'Action plans'],
  },
  sasria: {
    name: 'Sasria representative',
    copy: 'Explore anonymised aggregate patterns. Individual cases are never available in this role.',
    tabs: ['Aggregate insights'],
  },
};
