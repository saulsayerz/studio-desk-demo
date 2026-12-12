import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWorkspaceUpdate, homeFor, isDemoPersona, routeFor, routeHref, STUDIO_LEAD, TEAM_MEMBERS, teamFor, teamSection, visibleRecord, visibleWorkspace, workroomRoute } from '../src/access.js';
import { initialState } from '../src/data.js';
import { buildIcs, calendarEvents, designMilestones, getAlerts, notificationRecipients } from '../src/model.js';

const as = (viewer, state = initialState()) => ({ ...state, viewer });
const byId = (rows, id) => rows.find(row => row.id === id);

test('the three-workspace index is the lead’s home without replacing the existing studio overview', () => {
  const home = { name: 'home', focus: {} };
  const overview = { name: 'overview', focus: {} };
  assert.equal(homeFor(STUDIO_LEAD), 'home');
  assert.equal(routeFor(STUDIO_LEAD, home), home);
  assert.equal(routeFor(STUDIO_LEAD, overview), overview);
  for (const [team, people] of Object.entries(TEAM_MEMBERS)) for (const person of people) {
    assert.equal(homeFor(person), team);
    assert.deepEqual(routeFor(person, home), workroomRoute(team));
  }
});

test('the Production entrance opens Workbench while old catalogue and chair links still resolve', () => {
  const entrance = workroomRoute('production');
  const chair = { name: 'production', focus: { item: 'chair-001' } };
  assert.deepEqual(entrance, { name: 'production', focus: { tab: 'workbench' } });
  assert.equal(routeFor('Alya', entrance), entrance);
  assert.equal(routeFor('Alya', chair), chair);
  assert.deepEqual(teamSection('production'), ['library', 'Past builds']);
  assert.deepEqual(routeFor('Maya', entrance), workroomRoute('design'));
});

test('known personas land in the right workspace and restricted deep links lose their record focus', () => {
  const deepLink = { name: 'production', focus: { tab: 'boq', kind: 'boq', id: 'b-oak' } };
  assert.equal(routeFor(STUDIO_LEAD, deepLink), deepLink);
  assert.equal(routeHref(deepLink.name, deepLink.focus), '#production?tab=boq&kind=boq&id=b-oak');
  for (const [team, people] of Object.entries(TEAM_MEMBERS)) for (const person of people) {
    assert.ok(isDemoPersona(person));
    assert.equal(teamFor(person), team);
    const request = { name: team, focus: { tab: 'requests', id: 'req-024' } };
    assert.equal(routeFor(person, request), request);
    const calendar = { name: 'calendar', focus: { date: '2026-12-18' } };
    assert.equal(routeFor(person, calendar), calendar);
    for (const blocked of ['design', 'project', 'production', 'overview', 'assistant', 'checklist'].filter(name => name !== team)) {
      assert.deepEqual(routeFor(person, { ...deepLink, name: blocked }), workroomRoute(team));
    }
  }
  assert.deepEqual(routeFor('Maya', { ...deepLink, name: 'design' }), { name: 'design', focus: {} });
  assert.notEqual(teamFor('unknown'), null);
  assert.ok(!isDemoPersona('unknown'));
});

test('team data is scoped by workspace, not the owner name, and the Studio lead sees everything again', () => {
  const state = initialState();
  state.catalogue.push({ id: 'saved', title: 'Saved Production spec' });
  const design = visibleWorkspace(as('Maya', state));
  assert.ok(design.tasks.some(row => row.owner === 'Nico'));
  assert.ok(design.tasks.every(row => row.division === 'design'));
  assert.ok(design.invoices.every(row => row.division === 'design'));
  for (const key of ['projectContracts', 'vendors', 'deliveries', 'reports', 'boq', 'catalogue']) assert.deepEqual(design[key], []);
  assert.deepEqual(design.requests.map(r => r.id), ['req-024', 'req-021']);
  assert.deepEqual(design.activity.map(r => r.id), ['act-2']);

  const project = visibleWorkspace(as('Project manager', state));
  assert.ok(project.tasks.every(row => row.division === 'project'));
  assert.ok(project.invoices.every(row => row.division === 'project'));
  assert.deepEqual(project.meetings, []);
  assert.deepEqual(project.designContracts, []);
  assert.deepEqual(project.deliveries, state.deliveries);
  assert.deepEqual(project.requests.map(r => r.id), ['req-024', 'req-025']);

  const production = visibleWorkspace(as('Alya', state));
  assert.deepEqual(production.boq, state.boq); // Legacy assigned owner Rae does not change ownership of the row.
  assert.deepEqual(production.catalogue, state.catalogue);
  assert.deepEqual(production.requests.map(r => r.id), ['req-025', 'req-021']);
  assert.deepEqual(production.invoices, []);
  assert.deepEqual(visibleWorkspace(as(STUDIO_LEAD, state)), state);
});

test('record dialogs and activity can only resolve visible records', () => {
  const view = visibleWorkspace(as('Maya'));
  assert.ok(visibleRecord(view, { kind: 'contract', itemId: 'd-laras', projectId: 'laras' }));
  assert.ok(!visibleRecord(view, { kind: 'contract', itemId: 'd-laras', projectId: 'sora' }));
  assert.ok(!visibleRecord(view, { kind: 'contract', itemId: 'p-laras' }));
  assert.ok(!visibleRecord(view, { kind: 'task', itemId: 't-qa' }));
  assert.ok(visibleRecord(view, { kind: 'request', itemId: 'req-024' }));
  assert.ok(!visibleRecord(view, { kind: 'request', itemId: 'req-025' }));
  assert.ok(!visibleRecord(view, { id: 'act-1' }));
});

test('calendar exports and reminders include owned work and shared requests in both directions', () => {
  const state = as('Maya');
  state.requests.push({ id: 'outbound', projectId: 'laras', type: 'RFI', from: 'design', to: 'production', title: 'Check the prototype finish', due: '2026-12-16', status: 'open' });
  const view = visibleWorkspace(state);
  const events = calendarEvents(view);
  const alerts = getAlerts(view, 'laras');
  for (const rows of [events, alerts]) {
    assert.ok(rows.some(r => r.itemId === 'outbound'));
    assert.ok(rows.some(r => r.itemId === 'req-024'));
    assert.ok(rows.every(r => r.division === 'design' || r.kind === 'request'));
    assert.ok(rows.every(r => visibleRecord(view, r)));
  }
  const exported = buildIcs(events);
  assert.match(exported, /Check the prototype finish/);
  assert.match(exported, /Issue workspace plans/); // All projects, but still one team.
  assert.doesNotMatch(exported, /Site report|Electrical works|Oak wall cabinet|Confirm revised wall panel install/);
  assert.ok(designMilestones(state.designContracts[0]).every(row => TEAM_MEMBERS.design.includes(row.owner)));
});

test('scoped edits keep saved work and preferences for other roles, and reject out-of-team assignments', () => {
  const state = as('Maya');
  const original = structuredClone(state);
  const originalTask = state.tasks[0];
  const result = applyWorkspaceUpdate(state, draft => {
    assert.ok(!byId(draft.tasks, 't-handover'));
    Object.assign(byId(draft.tasks, 't-concept'), { status: 'done' });
    Object.assign(byId(draft.tasks, 't-lighting'), { owner: 'Dimas' });
    draft.tasks.push({ ...originalTask, id: 'new-design', owner: 'Rae' });
    draft.tasks.push({ ...originalTask, id: 'new-other', division: 'production', owner: 'Alya' });
    draft.tasks.push({ ...originalTask, id: 'wrong-owner', owner: 'Alya' });
    draft.tasks.push({ ...originalTask, id: 't-handover' });
    draft.vendors.push({ id: 'new-vendor' });
    draft.preferences.remindBefore = 90;
    draft.viewer = STUDIO_LEAD;
  }, { title: 'Task done', kind: 'task', division: 'design', itemId: 't-concept' }, 'laras');
  assert.equal(byId(result.tasks, 't-concept').status, 'done');
  assert.equal(byId(result.tasks, 't-lighting').owner, 'Nico');
  assert.ok(byId(result.tasks, 'new-design'));
  assert.ok(!byId(result.tasks, 'wrong-owner'));
  assert.ok(!byId(result.tasks, 'new-other'));
  assert.deepEqual(byId(result.tasks, 't-handover'), byId(state.tasks, 't-handover'));
  assert.deepEqual(result.vendors, state.vendors);
  assert.deepEqual(result.preferences, state.preferences);
  assert.deepEqual(state, original);
  assert.equal(result.viewer, 'Maya');
  assert.equal(result.activity[0].actor, 'Maya');
  assert.equal(visibleWorkspace(as(STUDIO_LEAD, result)).tasks.length, state.tasks.length + 1);
});

test('only the receiving team replies to a shared thread, without changing its audience', () => {
  const sent = applyWorkspaceUpdate(as('Dimas'), draft => {
    draft.requests.unshift({ id: 'test-rfc', number: 'RFC-777', projectId: 'laras', type: 'RFC', from: 'project', to: 'design', requestedBy: 'Dimas', assignee: 'Maya', title: 'Review the sample', detail: 'Can Design approve this finish?', status: 'open' });
  }, { title: 'RFC routed to Design', division: 'design', kind: 'request', itemId: 'test-rfc' }, 'laras');
  assert.ok(visibleWorkspace(as('Maya', sent)).requests.some(r => r.id === 'test-rfc'));
  assert.ok(!visibleWorkspace(as('Alya', sent)).requests.some(r => r.id === 'test-rfc'));
  const unauthorized = applyWorkspaceUpdate(sent, draft => { Object.assign(byId(draft.requests, 'test-rfc'), { status: 'answered', reply: 'Self-answered' }); });
  assert.equal(byId(unauthorized.requests, 'test-rfc').status, 'open');

  const answered = applyWorkspaceUpdate(as('Maya', sent), draft => {
    Object.assign(byId(draft.requests, 'test-rfc'), { status: 'answered', decision: 'confirmed', reply: 'Approved, use the matte finish.' });
  }, { title: 'RFC answered', division: 'project', kind: 'request', itemId: 'test-rfc' }, 'laras');
  const source = byId(visibleWorkspace(as('Dimas', answered)).requests, 'test-rfc');
  assert.equal(source.reply, 'Approved, use the matte finish.');
  assert.equal(source.answeredBy, 'Maya');
  assert.equal(source.detail, byId(sent.requests, 'test-rfc').detail);
  assert.ok(!visibleWorkspace(as('Alya', answered)).activity.some(r => r.itemId === 'test-rfc'));
  assert.deepEqual(notificationRecipients(answered.activity[0]), ['Dimas', 'Studio lead']);
  assert.ok(visibleRecord(visibleWorkspace(answered), answered.activity[0]));
});
