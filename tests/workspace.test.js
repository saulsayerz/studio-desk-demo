import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState } from '../src/data.js';
import { addDays, buildIcs, calendarEvents, daysBetween, DEMO_TODAY, eventsOn, getAlerts, makeUpdate, vendorConflicts, weekStart } from '../src/model.js';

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

test('a staff update records a lead inbox entry without mutating the previous state', () => {
  const source = initialState();
  const next = makeUpdate(source, d => { d.tasks[0].status = 'done'; }, { title: 'Task completed', division: 'Production', itemId: source.tasks[0].id }, 'laras');
  assert.equal(source.tasks[0].status, 'in-progress');
  assert.equal(next.tasks[0].status, 'done');
  assert.equal(next.activity[0].title, 'Task completed');
  assert.equal(next.activity[0].division, 'production');
  assert.equal(next.activity[0].projectId, 'laras');
});

test('ICS exports all-day intervals with escaped content and exclusive end dates', () => {
  const ics = buildIcs([{ id: 'x', date: '2026-12-15', end: '2026-12-17', title: 'Work, phase 1', description: 'Line one\nLine two' }]);
  assert.match(ics, /DTSTART;VALUE=DATE:20261215\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20261218\r\n/);
  assert.ok(ics.includes('SUMMARY:Work\\, phase 1'));
  assert.ok(ics.includes('DESCRIPTION:Line one\\nLine two'));
});
