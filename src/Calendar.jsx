import { useMemo, useState } from 'react';
import { ArrowDownToLine, CalendarDays, ChevronLeft, ChevronRight, Clock3, ListChecks, ReceiptText, UsersRound, Wrench } from 'lucide-react';
import { Badge, Button, Empty, Panel, SectionHead, Tabs, cx } from './ui.jsx';
import { addDays, buildIcs, calendarEvents, dateParts, daysBetween, DEMO_TODAY, DIVISIONS, eventsOn, fmtDate, monthStart, shiftMonth, weekStart } from './model.js';

const kindIcons = { task: ListChecks, meeting: UsersRound, invoice: ReceiptText, vendor: Wrench, delivery: Wrench, contract: CalendarDays, report: ListChecks, request: ListChecks, boq: Wrench };
const divisionFilters = [{ id: 'all', label: 'All teams' }, ...Object.entries(DIVISIONS).map(([id, d]) => ({ id, label: d.name }))];

function weekLabel(iso) {
  const start = weekStart(iso), last = addDays(start, 6);
  if (start.slice(0, 7) === last.slice(0, 7)) return `${start.slice(-2).replace(/^0/, '')}–${dateParts(last, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  return `${fmtDate(start)} – ${fmtDate(last, { year: true })}`;
}

const eventState = e => e.status === 'done' || e.status === 'paid' || e.status === 'complete' ? 'finished' : e.kind === 'task' && e.end < DEMO_TODAY ? 'late' : '';

function CalendarItem({ event, day, onOpen }) {
  const name = event.kind === 'boq' && event.date !== day ? `${day === event.end ? 'Finish: ' : ''}${event.title.replace(/^Start: /, '')}` : event.title;
  return <button className={cx('calendar-item', `team-${event.division}`, eventState(event))} onClick={() => onOpen(event)} type="button" title={name}>
    <span className="event-dot" aria-hidden="true"/><span>{name}</span>
  </button>;
}

function DayCell({ date, current, children, month, onSelect }) {
  const today = date === DEMO_TODAY;
  return <div className={cx('day-cell', today && 'is-today', current && 'is-selected', month && date.slice(0, 7) !== month && 'outside-month')}>
    <button className="day-label" type="button" onClick={() => onSelect(date)} aria-label={`Show ${fmtDate(date, { year: true })}${today ? ', demo today' : ''}`} aria-pressed={current}>
      {!month && <span>{dateParts(date, { weekday: 'short' })}</span>}<strong>{Number(date.slice(-2))}</strong>{today && !month && <span className="today-dot" aria-hidden="true"/>}
    </button>
    {children}
  </div>;
}

export function CalendarGrid({ date, events, mode = 'week', compact, selected, onSelect, onOpen }) {
  const first = mode === 'month' ? weekStart(monthStart(date)) : weekStart(date);
  const length = mode === 'month' ? Math.ceil(daysBetween(first, shiftMonth(date, 1)) / 7) * 7 : 7;
  const dates = Array.from({ length }, (_, i) => addDays(first, i));
  const limit = compact ? 3 : mode === 'month' ? 2 : 5;
  return <div className="calendar-scroll" tabIndex={0} aria-label={`${mode === 'month' ? 'Month' : 'Week'} calendar grid`}>
    {mode === 'month' && <div className="month-weekdays">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => <span key={x}>{x}</span>)}</div>}
    <div className={cx('day-grid', `grid-${mode}`, compact && 'grid-compact')}>
      {dates.map(day => { const shown = eventsOn(events, day); return <DayCell date={day} current={selected === day} month={mode === 'month' && date.slice(0, 7)} key={day} onSelect={onSelect}>
        <div className="day-items">{shown.slice(0, limit).map(e => <CalendarItem key={e.id} day={day} event={e} onOpen={onOpen}/>)}
          {shown.length > limit && <button type="button" className="day-more" onClick={() => onSelect(day)}>+{shown.length - limit} more</button>}
        </div>
      </DayCell>; })}
    </div>
  </div>;
}

export function CalendarLegend() {
  return <div className="calendar-legend" aria-label="Event colors">{Object.entries(DIVISIONS).map(([id, d]) => <span className={`team-${id}`} key={id}><i className="event-dot" />{d.name}</span>)}<span><i className="event-dot late-dot"/>Overdue</span></div>;
}

export function WeekPreview({ events, onOpen, onCalendar }) {
  const [date, setDate] = useState(DEMO_TODAY);
  return <Panel className="week-preview">
    <SectionHead title="Studio calendar" subtitle={weekLabel(date)} action={<div className="calendar-arrows"><Button variant="ghost" size="icon" icon={ChevronLeft} aria-label="Previous week" onClick={() => setDate(addDays(date, -7))}/><Button variant="ghost" size="icon" icon={ChevronRight} aria-label="Next week" onClick={() => setDate(addDays(date, 7))}/></div>}/>
    <CalendarGrid date={date} events={events} compact onSelect={onCalendar} onOpen={onOpen}/>
    <div className="calendar-foot"><CalendarLegend/><Button variant="ghost" size="sm" icon={CalendarDays} onClick={() => onCalendar(date)}>Full calendar</Button></div>
  </Panel>;
}

export default function Calendar({ state, project, focus, onOpen, notify }) {
  const [date, setDate] = useState(focus?.date || DEMO_TODAY);
  const [selected, setSelected] = useState(focus?.date || DEMO_TODAY);
  const [mode, setMode] = useState('week');
  const [division, setDivision] = useState('all');
  const [acrossProjects, setAcrossProjects] = useState(false);
  const events = useMemo(() => calendarEvents(state, acrossProjects ? '' : project.id).filter(e => division === 'all' || e.division === division), [state, acrossProjects, project.id, division]);
  const shown = eventsOn(events, selected);
  const label = mode === 'week' ? weekLabel(date) : dateParts(date, { month: 'long', year: 'numeric' });
  const after = offset => {
    const next = mode === 'week' ? addDays(date, offset * 7) : shiftMonth(date, offset);
    setDate(next); setSelected(next);
  };
  function download() {
    const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'studio-desk.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Calendar exported. You can import the .ics file into your calendar app.');
  }
  return <div className="feature-stack">
    <div className="calendar-controls"><Tabs items={divisionFilters} active={division} onChange={setDivision} label="Filter calendar by team"/><div className="control-align"><label className="checkbox-label"><input type="checkbox" checked={acrossProjects} onChange={e => setAcrossProjects(e.target.checked)}/> All projects</label><Button icon={ArrowDownToLine} onClick={download}>Export .ics</Button></div></div>
    <div className="calendar-layout">
      <Panel className="full-calendar">
        <div className="full-calendar-head"><div><h2>{label}</h2><p className="muted small">{acrossProjects ? 'All projects' : project.name}</p></div><div className="calendar-buttons"><Tabs items={[{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }]} active={mode} onChange={setMode} label="Calendar view"/><Button size="sm" onClick={() => { setDate(DEMO_TODAY); setSelected(DEMO_TODAY); }}>Demo today</Button><div className="calendar-arrows"><Button variant="ghost" size="icon" icon={ChevronLeft} aria-label={`Previous ${mode}`} onClick={() => after(-1)}/><Button variant="ghost" size="icon" icon={ChevronRight} aria-label={`Next ${mode}`} onClick={() => after(1)}/></div></div></div>
        <CalendarGrid date={date} mode={mode} events={events} selected={selected} onSelect={setSelected} onOpen={onOpen}/>
        <div className="calendar-foot"><CalendarLegend/></div>
      </Panel>
      <Panel className="agenda-panel"><SectionHead title={dateParts(selected, { weekday: 'long', day: 'numeric', month: 'long' })} subtitle={`${shown.length} ${shown.length === 1 ? 'item' : 'items'} on the calendar`}/>
        {shown.length ? <div className="agenda-list">{shown.map(e => { const Icon = kindIcons[e.kind] || Clock3; return <button className="agenda-row" type="button" key={e.id} onClick={() => onOpen(e)}><span className={cx('agenda-icon', `team-${e.division}`)}><Icon size={16}/></span><span><strong>{e.title}</strong><small>{DIVISIONS[e.division]?.name}{e.owner && ` · ${e.owner}`}{acrossProjects && ` · ${state.projects.find(p => p.id === e.projectId)?.name ?? ''}`}</small></span>{eventState(e) === 'late' && <Badge tone="red">Late</Badge>}</button>; })}</div> : <Empty title="A quiet day" description="No items in this date or filter." icon={CalendarDays}/>}
      </Panel>
    </div>
  </div>;
}
