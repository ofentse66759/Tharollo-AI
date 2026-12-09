import { STATUSES } from '../config.js';
import { escapeHtml as esc, formatDate, formatShortDate, isOverdue, renderOptions } from '../utils.js';

export function renderMetrics(cases) {
  const overdue = cases.filter(isOverdue).length;
  const resolved = cases.filter((item) => item.resolution?.confirmed).length;
  return `<div class="metrics">
    <div class="metric"><span>SYNTHETIC CASES</span><b>${cases.length}</b></div>
    <div class="metric"><span>OPEN</span><b>${cases.filter((item) => item.status !== 'Resolved').length}</b></div>
    <div class="metric"><span>OVERDUE</span><b style="color:${overdue ? '#a74d32' : 'var(--green)'}">${overdue}</b></div>
    <div class="metric"><span>STUDENT CONFIRMED</span><b>${resolved}</b></div>
  </div>`;
}

function renderStudentActions(item) {
  return `<div class="case-actions">
    ${item.collective ? `<button class="small-btn" data-action="join">Join concern · ${item.participants}</button>` : ''}
    <button class="small-btn" data-action="toggle">View timeline and messages</button>
    ${item.status === 'Awaiting Student Feedback' ? '<button class="small-btn primary" data-action="confirm">Confirm resolved</button><button class="small-btn" data-action="reopen">Still needs attention</button>' : ''}
    <button class="small-btn" data-action="message">Message management</button>
  </div>`;
}

function renderSrcActions(item) {
  return `<div class="case-actions"><button class="small-btn" data-action="toggle">View timeline</button>
    <button class="small-btn" data-action="recommend">Recommend institutional engagement</button></div>
    ${item.recommendation ? `<div class="resolution-row">SRC recommendation recorded: ${esc(item.recommendation)}</div>` : ''}`;
}

function renderManagementActions(item) {
  const deadline = item.deadline ? new Date(item.deadline).toISOString().slice(0, 10) : '';
  const planDue = item.plan?.due ? new Date(item.plan.due).toISOString().slice(0, 10) : '';
  const steps = (item.plan?.steps ?? []).join('\n');
  return `<div class="case-actions"><button class="small-btn" data-action="toggle">View timeline and messages</button>
    <button class="small-btn" data-action="manage">Update case</button></div>
    <div class="case-expand" data-manage hidden>
      <h4>Assign and update</h4><div class="form-grid">
        <div class="field"><label>Responsible unit</label><input data-owner value="${esc(item.owner ?? '')}" placeholder="e.g. Student Funding Office"></div>
        <div class="field"><label>Response deadline</label><input data-deadline type="date" value="${deadline}"></div>
        <div class="field"><label>Case status</label><select data-status>${renderOptions(STATUSES, item.status)}</select></div>
        <div class="field"><label>Student-visible update</label><input data-response placeholder="Write a short response"></div>
        <div class="field wide"><button class="small-btn primary" data-action="saveCase">Save ownership, deadline and update</button></div>
      </div>
      <h4>Action plan</h4><div class="form-grid">
        <div class="field"><label>Plan owner</label><input data-plan-owner value="${esc(item.plan?.owner ?? '')}" placeholder="Named role or responsible unit"></div>
        <div class="field"><label>Plan due date</label><input data-plan-due type="date" value="${planDue}"></div>
        <div class="field wide"><label>Steps (one action per line)</label><textarea data-steps>${esc(steps)}</textarea></div>
        <div class="field wide"><button class="small-btn" data-action="savePlan">Save action plan</button></div>
      </div>
    </div>`;
}

function renderTimeline(item) {
  const entries = (item.updates ?? []).map((update) => `<div class="timeline-row"><i></i><div>
    <b>${esc(update.type)}</b> · ${esc(update.text)}<small>${formatDate(update.at)} · ${esc(update.by)}</small>
  </div></div>`).join('');
  const plan = item.plan ? `<div class="resolution-row"><b>Action plan · owner ${esc(item.plan.owner)} · due ${formatShortDate(item.plan.due)}</b><br>
    ${item.plan.steps.map((step) => `• ${esc(step)}`).join('<br>')}</div>` : '';
  const resolution = item.resolution ? `<div class="resolution-row">Student feedback: ${item.resolution.confirmed ? 'Confirmed resolved' : 'Needs further attention'} · ${esc(item.resolution.comment ?? '')}</div>` : '';
  return `<h4>Transparent case timeline</h4>${entries}${plan}${resolution}`;
}

function renderMessages(item) {
  const messages = (item.messages ?? []).map((message) => `<div class="comment"><b>${esc(message.by)}</b> · ${formatDate(message.at)}<br>${esc(message.text)}</div>`).join('');
  return `<h4>Messages visible to the student</h4>${messages || '<div class="notice">No messages yet.</div>'}`;
}

export function renderCaseCard(item, view = 'student') {
  const overdue = isOverdue(item);
  const actions = view === 'student' ? renderStudentActions(item)
    : view === 'src' ? renderSrcActions(item)
      : renderManagementActions(item);
  return `<article class="case" data-case="${esc(item.id)}">
    <div class="case-top"><div><div class="case-title">${esc(item.title)}</div>
      <div class="case-meta">${esc(item.id)} · ${esc(item.university)} · ${esc(item.category)}${item.confidential ? ' · CONFIDENTIAL' : ''}</div>
    </div><span class="status">${esc(item.status)}</span></div>
    <p class="case-desc">${esc(item.description)}</p>
    <div class="case-foot"><span>${item.collective ? `◉ ${item.participants} students` : 'Individual concern'} · ${item.owner ? `Owner: ${esc(item.owner)}` : 'Awaiting owner'}</span>
      <span class="${overdue ? 'overdue' : ''}">${overdue ? 'OVERDUE · ' : ''}Due ${formatShortDate(item.deadline)}</span>
    </div>${actions}
    <div class="case-expand" data-timeline hidden>${renderTimeline(item)}${renderMessages(item)}</div>
  </article>`;
}
