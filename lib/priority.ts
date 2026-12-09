/* File: lib/priority.ts | Calculates case priority and overdue status. */
import type { Grievance, Priority } from '@/types';
import { elapsedDays, dateInput } from './utils';
export function priorityFor(item: Grievance): { value: Priority; reasons: string[] } {
  if (item.priorityOverride) return { value: item.priorityOverride.value, reasons: ['Human override: ' + item.priorityOverride.reason] };
  if (item.categories.some(category => ['Gender-based violence', 'Campus safety', 'Mental health support'].includes(category))) return { value: 'Urgent support', reasons: ['Safety or wellbeing requires timely human review.'] };
  const reasons = [];
  if (elapsedDays(item.created) >= 7) reasons.push('Unresolved for at least seven days');
  if (item.assignment?.due && item.assignment.due <= dateInput(2)) reasons.push('Response deadline is near or overdue');
  if (item.categories.some(category => ['Accessibility and disability support','Academic concerns','Student debt and financial exclusion','Registration','Food insecurity','Accommodation'].includes(category))) reasons.push('Education access or essential support may be affected');
  if (item.participants.length >= 5 && reasons.length) reasons.push('Multiple students report a similar issue');
  return { value: reasons.length ? 'Priority review' : 'Routine', reasons: reasons.length ? reasons : ['No immediate welfare or deadline concern recorded'] };
}
export function isOverdue(item: Grievance) {
  return item.status !== 'Resolved' && (Boolean(item.assignment?.due && item.assignment.due < dateInput()) || item.commitments.some(c => c.state === 'Promised' && c.due < dateInput()));
}
