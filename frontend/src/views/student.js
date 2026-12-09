import { CATEGORIES } from '../config.js';
import { renderCaseCard, renderMetrics } from '../components/case-card.js';
import { escapeHtml as esc, renderOptions } from '../utils.js';

export function renderStudentCases(cases) {
  const confirmedThisMonth = cases.filter((item) => item.resolution?.confirmed
    && new Date(item.resolution.at).getMonth() === new Date().getMonth()).length;
  const confirmedAllTime = cases.filter((item) => item.resolution?.confirmed).length;
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Your preview cases</h3>
    <div class="hint">Fictional examples and any cases you create in this browser.</div></div>
    <button class="small-btn primary" data-tab="1">＋ Report a concern</button></div>
    ${renderMetrics(cases)}<div class="case-list">${cases.length ? cases.map((item) => renderCaseCard(item, 'student')).join('') : '<div class="notice">No concerns yet. Report an individual or collective concern to begin.</div>'}</div>
  </div><div class="demo-card"><div class="demo-card-head"><div><h3>Monthly success measure</h3>
    <div class="hint">Student-confirmed resolutions · simulated preview figures, not university performance.</div></div><span class="chip">SIMULATED</span></div>
    <div class="metrics"><div class="metric"><span>THIS MONTH</span><b>${confirmedThisMonth}</b></div>
    <div class="metric"><span>ALL TIME</span><b>${confirmedAllTime}</b></div>
    <div class="metric"><span>MEASURE</span><b style="font-size:12px">Student confirmed</b></div>
    <div class="metric"><span>SOURCE</span><b style="font-size:12px">Synthetic cases</b></div></div></div>`;
}

export function renderStudentReportForm() {
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Report a concern</h3>
    <div class="hint">Use fictional information only. Do not enter personal or sensitive details.</div></div></div>
    <form id="reportForm" class="form-grid">
      <div class="field"><label for="university">University</label><select id="university"><option>Mahlathi University</option><option>Imbali University</option><option>Karoo Coast University</option></select></div>
      <div class="field"><label for="campus">Campus (optional)</label><input id="campus" placeholder="Campus name"></div>
      <div class="field wide"><label for="title">Short title</label><input id="title" required maxlength="120" placeholder="What needs attention?"></div>
      <div class="field wide"><label for="description">Describe the concern</label><textarea id="description" required minlength="15" placeholder="What happened, who is affected and what outcome would help?"></textarea></div>
      <div class="field"><label for="category">Category · keyword baseline suggestion</label><select id="category">${renderOptions(CATEGORIES, 'Other')}</select></div>
      <div class="field"><label>Concern type</label><label class="check-row"><input type="checkbox" id="collective"> This affects other students too; allow students to join</label></div>
      <div class="field wide"><div class="suggestion" id="suggestion">Baseline classifier: enter a description to see a keyword suggestion. This is not a trained AI model. You can change the category.</div></div>
      <div class="field wide"><label class="check-row"><input type="checkbox" id="confidential"> Mark confidential. This hides the case from SRC and Sasria views.</label></div>
      <div class="field wide"><button class="btn btn-primary" type="submit">Submit preview concern</button><div id="reportMessage" class="notice" role="status"></div></div>
    </form></div>`;
}
