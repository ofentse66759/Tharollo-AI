import { renderCaseCard, renderMetrics } from '../components/case-card.js';
import { escapeHtml as esc, formatShortDate, isOverdue } from '../utils.js';

export function renderCaseQueue(cases) {
  const sorted = [...cases].sort((left, right) => Number(isOverdue(right)) - Number(isOverdue(left)));
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Incoming and overdue cases</h3>
    <div class="hint">Confidential cases are included for the responsible university role.</div></div>
    <span class="chip">${cases.filter(isOverdue).length} OVERDUE</span></div>${renderMetrics(cases)}
    <div class="case-list">${sorted.map((item) => renderCaseCard(item, 'management')).join('')}</div></div>`;
}

export function renderActionPlans(cases) {
  const plans = cases.filter((item) => item.plan);
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Action plans and ownership</h3>
    <div class="hint">Every plan should have an owner, a due date and concrete steps.</div></div></div>
    ${plans.map((item) => `<div class="case"><div class="case-title">${esc(item.title)}</div>
      <div class="case-meta">${esc(item.id)}${item.confidential ? ' · Confidential case' : ''}</div>
      <div class="resolution-row"><b>${esc(item.plan.owner)}</b> · due ${formatShortDate(item.plan.due)}<br>${item.plan.steps.map((step) => `• ${esc(step)}`).join('<br>')}</div>
      <button class="small-btn" data-open="${esc(item.id)}">Open case</button></div>`).join('') || '<div class="notice">No action plans yet. Open a case from the queue to create one.</div>'}</div>`;
}
