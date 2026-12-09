export const $ = (selector, root = document) => root.querySelector(selector);

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function formatDate(value) {
  return new Date(value).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatShortDate(value) {
  return new Date(value).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

export function createId() {
  return Math.random().toString(36).slice(2, 9).toUpperCase();
}

export const now = () => new Date().toISOString();

export function daysFromToday(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

export function isOverdue(item) {
  return item.status !== 'Resolved' && item.deadline && Date.parse(item.deadline) < Date.now();
}

export function renderOptions(values, selected) {
  return values.map((value) => `<option ${value === selected ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
}
