import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visibleWorkspace } from '../src/access.js';
import { initialState } from '../src/data.js';
import { addDays, buildIcs, calendarEvents, daysBetween, DEMO_TODAY, designMilestones, eventsOn, getAlerts, inboxQueues, layoutWeekRanges, makeUpdate, notificationRecipients, paymentDue, paymentWaitsForDelivery, vendorConflicts, weekStart } from '../src/model.js';

test('calendar aligns to Monday and preserves dates across months and years', () => {
  assert.equal(weekStart(DEMO_TODAY), '2026-12-14');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-31', '2027-01-02'), 2);
});

test('the shared calendar includes work from all teams and can scope to a project', () => {
  const s = initialState();
  const e = calendarEvents(s, 'laras');
  assert.deepEqual(new Set(e.map(x => x.division)), new Set(['design', 'project', 'production']));
  assert.ok(e.every(x => x.projectId === 'laras'));
  assert.ok(e.some(x => x.kind === 'delivery' && x.date === '2026-12-18'));
  assert.ok(eventsOn(e, '2026-12-17').some(x => x.itemId === 'v-elec'));
  assert.equal(eventsOn(e, '2026-12-16')[0].date, '2026-12-16');
});

test('only booked vendors at the same location with intersecting dates are flagged', () => {
  const s = initialState();
  assert.deepEqual(vendorConflicts(s.vendors, 'laras').map(x => x.location), ['Level 1']);
  s.vendors.find(x => x.id === 'v-frame').start = '2026-12-18';
  assert.equal(vendorConflicts(s.vendors, 'laras').length, 0);
});

test('weekly work bars clip at the week boundary and overlapping bookings stay separate', () => {
  const events = [{ title: 'Build', date: '2026-12-10', end: '2026-12-16' },
    { title: 'First fix', date: '2026-12-16', end: '2026-12-18' },
    { title: 'Finish', date: '2026-12-19', end: '2026-12-23' },
    { title: 'One day', date: '2026-12-20', end: '2026-12-20' }];
  assert.deepEqual(layoutWeekRanges(events, '2026-12-14').map(({ event, column, width, row }) => [event.title, column, width, row]),
    [['Build', 1, 3, 1], ['First fix', 3, 3, 2], ['Finish', 6, 2, 1]]);
});

test('contract stages start and finish within the agreement and share their ranges with the calendar', () => {
  const s = initialState();
  const c = s.designContracts[0];
  const stages = designMilestones(c);
  assert.equal(stages.length, 5);
  assert.equal(stages[0].start, c.start);
  assert.equal(stages.at(-1).due, c.end);
  assert.ok(stages.every(t => t.start >= c.start && t.start <= t.due && t.due <= c.end));
  assert.ok(designMilestones({ ...c, end: c.start }).every(t => t.due === c.start));
  s.tasks.push({ ...stages[4], id: 'stage', projectId: c.projectId, division: 'design', status: 'todo' });
  const event = calendarEvents(s, c.projectId).find(e => e.itemId === 'stage');
  assert.equal(event.date, stages[4].start);
  assert.equal(event.end, c.end);
});

test('marking a task done, delivery confirmed, or invoice paid clears its reminder', () => {
  const s = initialState();
  const ids = ['t-concept', 'del-41', 'inv-026'];
  assert.ok(ids.every(id => getAlerts(s, 'laras').some(a => a.itemId === id)));
  assert.ok(!getAlerts(s, 'laras').some(a => a.itemId === 'del-42')); // already confirmed
  assert.ok(!getAlerts(s, 'laras').some(a => a.itemId === 'del-43')); // outside 3-day window
  s.tasks[0].status = 'done';
  s.deliveries[0].status = 'confirmed';
  s.invoices[0].status = 'paid';
  assert.ok(ids.every(id => !getAlerts(s, 'laras').some(a => a.itemId === id)));
});

test('a staff update records an activity entry without mutating the previous state', () => {
  const source = initialState();
  const next = makeUpdate(source, d => { d.tasks[0].status = 'done'; }, { title: 'Task completed', division: 'Production', itemId: source.tasks[0].id }, 'laras');
  assert.equal(source.tasks[0].status, 'in-progress');
  assert.equal(next.tasks[0].status, 'done');
  assert.equal(next.activity[0].title, 'Task completed');
  assert.equal(next.activity[0].division, 'production');
  assert.equal(next.activity[0].projectId, 'laras');
});

test('a supplier item can override the reminder window, including reminder on the day only', () => {
  const s = initialState();
  const d = s.deliveries.find(d => d.id === 'del-41');
  d.reminderDays = 0;
  assert.ok(!getAlerts(s, d.projectId).some(a => a.itemId === d.id));
  assert.equal(getAlerts(s, d.projectId, d.due).find(a => a.itemId === d.id).label, 'Due today');
  d.reminderDays = 4;
  assert.ok(getAlerts(s, d.projectId).some(a => a.itemId === d.id));
});

test('linked Design invoices follow the milestone date in the calendar and reminders', () => {
  const s = initialState();
  const invoice = s.invoices[0];
  s.tasks.push({ id: 'milestone-test', title: 'Handoff', milestoneKey: 'Handoff', projectId: invoice.projectId, division: 'design', status: 'todo', due: '2026-12-22' });
  invoice.milestoneId = 'milestone-test';
  assert.equal(paymentDue(s, invoice), '2026-12-22');
  assert.equal(calendarEvents(s).find(e => e.itemId === invoice.id).date, '2026-12-22');
  assert.ok(!getAlerts(s).some(n => n.itemId === invoice.id));
  s.tasks.at(-1).due = DEMO_TODAY;
  assert.equal(getAlerts(s).find(n => n.itemId === invoice.id).date, DEMO_TODAY);
});

test('a delivery-linked instalment starts reminding only after confirmation', () => {
  const s = initialState();
  const invoice = s.invoices.find(i => i.id === 'pay-033');
  invoice.deliveryId = 'del-41';
  assert.ok(paymentWaitsForDelivery(s, invoice));
  assert.ok(!getAlerts(s).some(n => n.itemId === invoice.id));
  s.deliveries.find(d => d.id === 'del-41').status = 'confirmed';
  assert.ok(!paymentWaitsForDelivery(s, invoice));
  assert.ok(getAlerts(s).some(n => n.itemId === invoice.id));
});

test('the overdue pop-up labels the owner and both escalation recipients', () => {
  const s = initialState();
  const notice = getAlerts(s).find(n => n.itemId === 't-concept');
  assert.ok(notice.escalated);
  assert.deepEqual(notificationRecipients(notice), ['Maya', 'Studio lead', 'Project manager']);
});

test('approval notices label both reviewers and clear on approval', () => {
  const s = initialState();
  Object.assign(s.reports[1], { status: 'published', reviewStatus: 'pending' });
  const id = `approval-${s.reports[1].id}`;
  assert.deepEqual(notificationRecipients(getAlerts(s).find(n => n.id === id)), ['Studio lead', 'Project manager']);
  s.reports[1].reviewStatus = 'approved';
  assert.ok(!getAlerts(s).some(n => n.id === id));
});

test('Inbox separates response work from deadlines without repeating requests', () => {
  const s = initialState();
  const { requests, followUps, deadlines } = inboxQueues(s, 'laras');
  assert.deepEqual(requests.map(r => [r.id, r.due]), [['req-024', '2026-12-16'], ['req-025', '2026-12-18']]);
  assert.ok(followUps.some(item => item.label === 'Schedule conflict'));
  assert.ok(followUps.some(item => item.label === 'Issue flagged'));
  assert.equal(deadlines[0].label, 'Overdue');
  assert.ok(deadlines.some(item => item.label === 'Due today'));
  assert.ok(deadlines.some(item => item.itemId === 'del-41'));
  assert.ok(deadlines.every(item => item.kind !== 'request' && item.projectId === 'laras'));
  assert.deepEqual(deadlines.map(item => item.date), deadlines.map(item => item.date).sort());

  s.requests[0].status = 'answered';
  s.tasks.find(t => t.id === 't-concept').status = 'done';
  s.preferences.invoices = false;
  const updated = inboxQueues(s, 'laras');
  assert.ok(!updated.requests.some(r => r.id === 'req-024'));
  assert.ok(!updated.deadlines.some(item => item.itemId === 't-concept' || item.kind === 'invoice'));
});

test('Inbox keeps sent requests and reviewer decisions in the correct role', () => {
  const s = initialState();
  Object.assign(s.reports[1], { status: 'published', reviewStatus: 'pending' });
  const inbox = (viewer, team) => inboxQueues(visibleWorkspace({ ...s, viewer }), 'laras', team);
  const dimas = inbox('Dimas', 'project');
  assert.deepEqual(dimas.requests.map(r => r.id), ['req-025']);
  assert.deepEqual(dimas.waiting.map(r => r.id), ['req-024']);
  assert.ok(!dimas.followUps.some(item => item.kind === 'report'));
  assert.ok(inbox('Project manager', 'project').followUps.some(item => item.itemId === 'report-51'));
  assert.ok(inbox('Studio lead').followUps.some(item => item.itemId === 'report-51'));
  assert.deepEqual(inbox('Maya', 'design').requests.map(r => r.id), ['req-024']);
  assert.ok(inbox('Maya', 'design').deadlines.every(item => item.division === 'design'));
  assert.deepEqual(inbox('Alya', 'production').waiting.map(r => r.id), ['req-025']);
});

test('a named RFC and its reply label the intended recipients in the pop-up', () => {
  const s = initialState();
  const record = { id: 'req-testing', projectId: 'laras', type: 'RFC', from: 'project', to: 'design', status: 'open', requestedBy: 'Dimas', assignee: 'Maya' };
  const sent = makeUpdate(s, d => d.requests.unshift(record), { title: 'RFC routed to Design', division: 'design', kind: 'request', itemId: record.id }, record.projectId);
  assert.deepEqual(notificationRecipients(sent.activity[0]), ['Maya', 'Studio lead']);
  const answered = makeUpdate(sent, d => { d.requests[0].status = 'answered'; }, { title: 'RFC answered', division: 'project', kind: 'request', itemId: record.id }, record.projectId);
  assert.deepEqual(notificationRecipients(answered.activity[0]), ['Dimas', 'Studio lead']);
});

test('ICS exports all-day intervals with escaped content and exclusive end dates', () => {
  const ics = buildIcs([{ id: 'x', date: '2026-12-15', end: '2026-12-17', title: 'Work, phase 1', description: 'Line one\nLine two' }]);
  assert.match(ics, /DTSTART;VALUE=DATE:20261215\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20261218\r\n/);
  assert.ok(ics.includes('SUMMARY:Work\\, phase 1'));
  assert.ok(ics.includes('DESCRIPTION:Line one\\nLine two'));
});
