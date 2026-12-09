import { escapeHtml as esc } from '../utils.js';

export function renderAggregateInsights(cases) {
  // Filter confidential cases before deriving any aggregate so their fields never reach this view.
  const visible = cases.filter((item) => !item.confidential);
  const categoryTotals = {};
  visible.forEach((item) => {
    categoryTotals[item.category] = (categoryTotals[item.category] ?? 0) + (item.participants ?? 1);
  });
  const rows = Object.entries(categoryTotals).sort((left, right) => right[1] - left[1]);
  const max = Math.max(1, ...rows.map(([, count]) => count));
  const resolved = visible.filter((item) => item.resolution?.confirmed).length;

  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Anonymised aggregate insights</h3>
    <div class="hint">This role cannot access individual student cases or confidential reports.</div></div><span class="chip">AGGREGATE ONLY</span></div>
    <div class="metrics"><div class="metric"><span>NON-CONFIDENTIAL PREVIEW CASES</span><b>${visible.length}</b></div>
      <div class="metric"><span>STUDENTS REPRESENTED · SIMULATED</span><b>${visible.reduce((sum, item) => sum + (item.participants ?? 1), 0)}</b></div>
      <div class="metric"><span>STUDENT-CONFIRMED · SIMULATED</span><b>${resolved}</b></div>
      <div class="metric"><span>DATA SOURCE</span><b style="font-size:12px">Synthetic · browser only</b></div></div>
    <h3 style="font-size:11px;margin:18px 0 8px">Category totals · simulated</h3>
    ${rows.map(([category, count]) => `<div class="bar-row"><span>${esc(category)}</span><span class="bar"><i style="width:${count / max * 100}%"></i></span><b>${count}</b></div>`).join('') || '<div class="notice">No aggregated data yet.</div>'}
    <div class="resolution-row" style="margin-top:15px">No names, descriptions, university IDs or individual case references are shown here. Small-category counts can still be identifying in real systems; this synthetic prototype is not a production disclosure-control system.</div>
    <p class="notice">Every figure is simulated. It is not a real institutional performance measure and must not be used for decisions about individual students.</p></div>`;
}
