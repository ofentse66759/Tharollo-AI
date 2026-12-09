import { ROLE_INFO, STATUSES } from './config.js';
import { loadCases, createDemoCases, saveCases } from './store.js';
import { suggestCategory } from './classifier.js';
import { $, escapeHtml as esc, formatDate, formatShortDate, createId, now, daysFromToday } from './utils.js';
import { renderStudentCases, renderStudentReportForm } from './views/student.js';
import { renderSharedConcerns, renderCategoryPatterns } from './views/src.js';
import { renderCaseQueue, renderActionPlans } from './views/management.js';
import { renderAggregateInsights } from './views/sasria.js';

const state = { cases: loadCases(), role: 'student', tab: 0 };

const journeyStages = {
  report: {
    number: '01', kicker: 'STUDENT LED', title: 'Start with what needs to change.',
    description: 'The student describes an individual or shared concern, checks the suggested category, and chooses what information to share.',
    meta: 'VISIBLE TO THE STUDENT · CONFIDENTIALITY CHOICE',
  },
  coordinate: {
    number: '02', kicker: 'CLEAR OWNERSHIP', title: 'Put a responsible team on the next step.',
    description: 'The university assigns a responsible unit and response date. The SRC can help identify shared themes from non-confidential cases.',
    meta: 'NAMED OWNER · DATED UPDATE · HUMAN REVIEW',
  },
  resolve: {
    number: '03', kicker: 'STUDENT CONFIRMED', title: 'Close the loop with the student.',
    description: 'Actions and replies stay on the case timeline. The student confirms whether the concern was resolved or asks for further attention.',
    meta: 'VISIBLE TIMELINE · FEEDBACK · OUTCOME',
  },
};

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function renderNavigation() {
  const role = ROLE_INFO[state.role];
  $('#roleIntro').innerHTML = `<strong>${esc(role.name)}</strong><p>${esc(role.copy)}</p>`;
  $('#demoTabs').innerHTML = role.tabs.map((label, index) => `<button class="${state.tab === index ? 'active' : ''}" data-tab="${index}">${esc(label)}</button>`).join('');
}

function notificationsForRole() {
  if (state.role === 'sasria') return [];
  const targetRole = { student: 'Student', src: 'SRC representative', management: 'University management' }[state.role];
  return state.cases.flatMap((item) => (item.notifications ?? [])
    .filter((notification) => notification.to === targetRole)
    .map((notification) => ({ ...notification, caseId: item.id, confidential: item.confidential })))
    .filter((notification) => state.role === 'student' || !notification.confidential)
    .sort((left, right) => Date.parse(right.at) - Date.parse(left.at))
    .slice(0, 5);
}

function renderNotifications() {
  const notices = notificationsForRole();
  if (state.role === 'sasria') {
    return '<div class="demo-banner">Aggregate-only role: individual case notifications are not available here.</div>';
  }
  if (!notices.length) return '';
  return `<div class="demo-card"><div class="demo-card-head"><div><h3>Recent role notifications</h3>
    <div class="hint">Relevant case updates in this browser preview.</div></div><span class="chip">${notices.length} UPDATES</span></div>
    ${notices.map((notice) => `<div class="comment"><b>${esc(notice.caseId)} · ${esc(notice.type)}</b><br>${esc(notice.text)}
      <small style="display:block;margin-top:4px;color:#858d84">${formatDate(notice.at)}</small></div>`).join('')}</div>`;
}

function renderCurrentView() {
  const { cases, role, tab } = state;
  if (role === 'student') return tab === 0 ? renderStudentCases(cases) : renderStudentReportForm();
  if (role === 'src') return tab === 0 ? renderSharedConcerns(cases) : renderCategoryPatterns(cases);
  if (role === 'management') return tab === 0 ? renderCaseQueue(cases) : renderActionPlans(cases);
  return renderAggregateInsights(cases);
}

function render() {
  renderNavigation();
  $('#demoViews').innerHTML = `${renderNotifications()}${renderCurrentView()}`;
  bindViewEvents();
}

function addUpdate(item, { actor, text, status = item.status, type = status, studentMessage = false }) {
  const at = now();
  item.status = status;
  item.updates ??= [];
  item.notifications ??= [];
  item.messages ??= [];
  item.updates.push({ type, text, at, by: actor });

  const recipients = actor === 'University management'
    ? ['Student', ...(!item.confidential ? ['SRC representative'] : [])]
    : actor === 'SRC representative'
      ? ['University management', 'Student']
      : actor === 'Student' ? ['University management'] : [];
  recipients.forEach((to) => item.notifications.push({ to, type: status, text, at }));

  if (actor === 'University management' && studentMessage) item.messages.push({ by: actor, text, at });
}

function submitReport(form) {
  const item = {
    id: `THA-${createId()}`,
    title: $('#title').value.trim(),
    university: $('#university').value,
    campus: $('#campus').value.trim(),
    description: $('#description').value.trim(),
    category: $('#category').value,
    confidential: $('#confidential').checked,
    collective: $('#collective').checked,
    participants: 1,
    status: 'Submitted',
    createdAt: now(),
    owner: '',
    deadline: daysFromToday(5),
    updates: [],
    notifications: [],
    messages: [],
    plan: null,
    recommendation: '',
    resolution: null,
  };
  addUpdate(item, { actor: 'Student', text: 'Concern submitted by a student.', status: 'Submitted' });
  addUpdate(item, { actor: 'Student', text: `Student confirmed category: ${item.category}.`, status: 'Classified' });
  state.cases.unshift(item);
  persist();
  state.tab = 0;
  showToast(`Concern recorded as ${item.id}. Synthetic data stays in this browser.`);
  render();
  form.reset();
}

function persist() {
  saveCases(state.cases);
}

function getCase(button) {
  const card = button.closest('[data-case]');
  return { card, item: state.cases.find((candidate) => candidate.id === card?.dataset.case) };
}

function saveManagementUpdate(card, item) {
  const owner = card.querySelector('[data-owner]').value.trim();
  const deadline = card.querySelector('[data-deadline]').value;
  const requestedStatus = card.querySelector('[data-status]').value;
  const response = card.querySelector('[data-response]').value.trim();
  if (!owner || !deadline) return showToast('Add a responsible unit and response deadline.');

  const ownerChanged = owner !== item.owner;
  item.owner = owner;
  item.deadline = new Date(`${deadline}T17:00:00`).toISOString();
  const nextStatus = ownerChanged && STATUSES.indexOf(item.status) < STATUSES.indexOf('Assigned') && requestedStatus === 'Classified'
    ? 'Assigned'
    : requestedStatus;
  if (ownerChanged) {
    const assignmentStatus = STATUSES.indexOf(item.status) < STATUSES.indexOf('Assigned') ? 'Assigned' : item.status;
    addUpdate(item, { actor: 'University management', text: `Assigned to ${owner}.`, status: assignmentStatus, type: 'Assigned', studentMessage: true });
  }
  if (nextStatus !== item.status) {
    addUpdate(item, { actor: 'University management', text: `Case status updated to ${nextStatus}.`, status: nextStatus, studentMessage: true });
  }
  if (response) {
    item.updates.push({ type: 'Management response', text: response, at: now(), by: 'University management' });
    item.messages.push({ by: 'University management', text: response, at: now() });
    item.notifications.push({ to: 'Student', type: 'Management response', text: response, at: now() });
    if (!item.confidential) item.notifications.push({ to: 'SRC representative', type: 'Management response', text: response, at: now() });
  }
  persist();
  showToast('Case ownership and update saved.');
}

function saveActionPlan(card, item) {
  const owner = card.querySelector('[data-plan-owner]').value.trim();
  const dueDate = card.querySelector('[data-plan-due]').value;
  const steps = card.querySelector('[data-steps]').value.split('\n').map((step) => step.trim()).filter(Boolean);
  if (!owner || !dueDate || !steps.length) return showToast('Add a plan owner, due date and at least one step.');

  item.plan = { owner, due: new Date(`${dueDate}T17:00:00`).toISOString(), steps };
  const status = STATUSES.indexOf(item.status) < STATUSES.indexOf('Action Plan') ? 'Action Plan' : item.status;
  addUpdate(item, { actor: 'University management', text: 'An action plan was added with an owner, due date and steps.', status, studentMessage: true });
  persist();
  showToast('Action plan saved.');
}

function handleCaseAction(button) {
  const { card, item } = getCase(button);
  if (!item) return;
  const action = button.dataset.action;

  if (action === 'toggle') {
    const timeline = card.querySelector('[data-timeline]');
    timeline.hidden = !timeline.hidden;
    return;
  }
  if (action === 'manage') {
    const form = card.querySelector('[data-manage]');
    form.hidden = !form.hidden;
    return;
  }
  if (action === 'join') {
    item.participants = (item.participants ?? 1) + 1;
    item.notifications ??= [];
    item.updates.push({ type: 'Collective update', text: 'A student joined this collective concern.', at: now(), by: 'Student' });
    item.notifications.push({ to: 'University management', type: 'Collective update', text: 'A student joined this collective concern.', at: now() });
    showToast('You joined the collective concern.');
  } else if (action === 'recommend') {
    item.recommendation = `Recommend a meeting with the responsible university unit and a student update by ${formatShortDate(item.deadline)}.`;
    addUpdate(item, { actor: 'SRC representative', text: item.recommendation, type: 'SRC recommendation' });
    showToast('Recommendation recorded for this preview case.');
  } else if (action === 'saveCase') {
    saveManagementUpdate(card, item);
  } else if (action === 'savePlan') {
    saveActionPlan(card, item);
  } else if (action === 'message') {
    const message = prompt('Write a fictional message to university management:');
    if (!message?.trim()) return;
    item.messages.push({ by: 'Student', text: message.trim(), at: now() });
    item.updates.push({ type: 'Student message', text: 'A student sent a message to university management.', at: now(), by: 'Student' });
    item.notifications.push({ to: 'University management', type: 'Student message', text: 'A student sent a message to university management.', at: now() });
    showToast('Message added to the case timeline.');
  } else if (action === 'confirm') {
    const comment = prompt('Optional note: what shows that this concern was resolved?') ?? '';
    item.resolution = { confirmed: true, comment, at: now() };
    addUpdate(item, { actor: 'Student', text: 'Student confirmed that the concern was resolved.', status: 'Resolved' });
    showToast('Student-confirmed resolution recorded.');
  } else if (action === 'reopen') {
    const comment = prompt('What still needs attention?') ?? '';
    item.resolution = { confirmed: false, comment, at: now() };
    addUpdate(item, { actor: 'Student', text: `Student says further attention is needed.${comment ? ` ${comment}` : ''}`, status: 'Under Review' });
    showToast('Case returned for further attention.');
  }

  persist();
  render();
}

function bindViewEvents() {
  $('#demoViews').querySelectorAll('[data-tab="1"]').forEach((button) => {
    button.addEventListener('click', () => setTab(1));
  });
  $('#demoViews').querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => handleCaseAction(button));
  });
  $('#demoViews').querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => {
      state.tab = 0;
      render();
      const managementForm = document.querySelector(`[data-case="${button.dataset.open}"] [data-manage]`);
      if (managementForm) managementForm.hidden = false;
    });
  });

  const form = $('#reportForm');
  if (!form) return;
  $('#description').addEventListener('input', () => {
    const suggestion = suggestCategory(`${$('#title').value} ${$('#description').value}`);
    $('#suggestion').innerHTML = `Keyword baseline suggests <b>${esc(suggestion)}</b>. This is not a trained AI model. <button class="small-btn" type="button" data-use-suggestion="${esc(suggestion)}">Use suggestion</button>`;
  });
  $('#suggestion').addEventListener('click', (event) => {
    const applyButton = event.target.closest('[data-use-suggestion]');
    if (applyButton) $('#category').value = applyButton.dataset.useSuggestion;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitReport(form);
  });
}

function setTab(tab) {
  state.tab = tab;
  render();
}

function getPlanningAggregate() {
  const category = $('#planningCategory').value;
  const visibleCases = state.cases.filter((item) => !item.confidential);
  const matchingCases = visibleCases.filter((item) => item.category === category);
  return {
    category,
    cases: matchingCases.length,
    participants: matchingCases.reduce((sum, item) => sum + (item.participants ?? 1), 0),
    target: Number($('#responseTarget').value),
  };
}

function renderPlanningAggregate() {
  const aggregate = getPlanningAggregate();
  $('#planningCaseCount').textContent = aggregate.cases;
  $('#planningPeopleCount').textContent = aggregate.participants;
  $('#responseTargetLabel').textContent = `${aggregate.target} working ${aggregate.target === 1 ? 'day' : 'days'}`;
  $('#planningTargetMetric').textContent = `${aggregate.target} day${aggregate.target === 1 ? '' : 's'}`;
}

function createPlanningDraft() {
  const aggregate = getPlanningAggregate();
  $('#planningDraft').value = [
    'Coordination planning note · synthetic preview',
    '',
    `Theme: ${aggregate.category}`,
    `Synthetic preview: ${aggregate.cases} non-confidential case records, representing ${aggregate.participants} simulated participants.`,
    `Suggested next step: identify the responsible university unit and agree a student update target within ${aggregate.target} working ${aggregate.target === 1 ? 'day' : 'days'}.`,
    'Review the outcome with affected students and record whether further action is needed.',
    '',
    'Illustrative planning prompt only. This is not a live alert, an institutional commitment, or an email. No student-level details are included.',
  ].join('\n');
  $('#planningStatus').textContent = 'Local draft created from aggregate synthetic data. Nothing was sent or saved.';
}

$('#roleSelect').addEventListener('change', () => {
  state.role = $('#roleSelect').value;
  state.tab = 0;
  render();
});

$('#journeySteps').addEventListener('click', (event) => {
  const button = event.target.closest('[data-journey]');
  if (!button) return;
  const stage = journeyStages[button.dataset.journey];
  if (!stage) return;

  $('#journeySteps').querySelectorAll('[data-journey]').forEach((stepButton) => {
    const selected = stepButton === button;
    stepButton.classList.toggle('active', selected);
    stepButton.setAttribute('aria-pressed', String(selected));
  });
  $('#journeyNumber').textContent = stage.number;
  $('#journeyKicker').textContent = stage.kicker;
  $('#journeyTitle').textContent = stage.title;
  $('#journeyDescription').textContent = stage.description;
  $('#journeyMeta').textContent = stage.meta;
});

$('#planningCategory').addEventListener('change', renderPlanningAggregate);
$('#responseTarget').addEventListener('input', renderPlanningAggregate);
$('#createPlanningDraft').addEventListener('click', createPlanningDraft);

$('#demoTabs').addEventListener('click', (event) => {
  const tabButton = event.target.closest('[data-tab]');
  if (tabButton) setTab(Number(tabButton.dataset.tab));
});

$('#resetDemo').addEventListener('click', () => {
  if (!confirm('Reset this browser’s Tharollo AI preview data to the fictional example cases?')) return;
  state.cases = createDemoCases();
  persist();
  render();
  showToast('Preview data reset.');
});

$('#mobileMenu').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
$('#navLinks').addEventListener('click', (event) => {
  if (event.target.tagName === 'A') $('#navLinks').classList.remove('open');
});

window.addEventListener('tharollo-update', () => {
  render();
  renderPlanningAggregate();
});

fetch('/api/historical-analytics')
  .then((response) => response.ok ? response.json() : Promise.reject(new Error('Historical research unavailable')))
  .then((data) => {
    const coverage = data.coverage;
    $('#researchFacts').textContent = `Historical research is recalculated from the supplied curated files: ${Number(coverage.cleanedRows).toLocaleString()} cleaned rows, including ${Number(coverage.verifiedClusters).toLocaleString()} verified event clusters across ${coverage.universities} listed universities. These are historical source records, not current student reports. ${data.provenance ?? ''}`;
  })
  .catch(() => {
    $('#researchFacts').textContent = 'Project historical analytics are unavailable in this preview. Historical evidence remains separate from all synthetic preview cases.';
  });

render();
renderPlanningAggregate();
