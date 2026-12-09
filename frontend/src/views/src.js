import { renderCaseCard } from '../components/case-card.js';
import { escapeHtml as esc } from '../utils.js';

export function renderSharedConcerns(cases) {
  const visible = cases.filter((item) => !item.confidential);
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Non-confidential shared concerns</h3>
    <div class="hint">Confidential cases are excluded from this view.</div></div><span class="chip">${visible.length} VISIBLE</span></div>
    ${visible.length ? `<div class="case-list">${visible.map((item) => renderCaseCard(item, 'src')).join('')}</div>` : '<div class="notice">No non-confidential concerns to review.</div>'}</div>`;
}

export function renderCategoryPatterns(cases) {
  const totals = {};
  cases.filter((item) => !item.confidential).forEach((item) => {
    totals[item.category] = (totals[item.category] ?? 0) + (item.participants ?? 1);
  });
  const rows = Object.entries(totals).sort((left, right) => right[1] - left[1]);
  const max = Math.max(1, ...rows.map(([, count]) => count));
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Common categories</h3>
    <div class="hint">Student counts are synthetic and include collective participation.</div></div><span class="chip">AGGREGATED DEMO DATA</span></div>
    ${rows.map(([category, count]) => `<div class="bar-row"><span>${esc(category)}</span><span class="bar"><i style="width:${count / max * 100}%"></i></span><b>${count}</b></div>`).join('') || '<div class="notice">No data yet.</div>'}
    <p class="notice">Use shared themes to recommend constructive institutional engagement. These counts are not representative research or a measure of student opinion.</p></div>`;
}
