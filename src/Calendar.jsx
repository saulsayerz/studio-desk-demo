import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowRight, ChevronLeft, ChevronRight, Plus, SlidersHorizontal } from 'lucide-react';
import { Button, Sheet, Tabs, cx } from './ui.jsx';
import { addDays, buildIcs, calendarEvents, dateParts, daysBetween, DEMO_TODAY, DIVISIONS, eventsOn, fmtDate, layoutWeekRanges, monthStart, shiftMonth, weekStart } from './model.js';
import './schedule.css';

const divisionFilters = [{ id: 'all', label: 'All teams' }, ...Object.entries(DIVISIONS).map(([id, d]) => ({ id, label: d.name }))];
const viewModes = [{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }];
const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function weekLabel(iso) {
  const start = weekStart(iso), end = addDays(start, 6);
  if (start.slice(0, 7) === end.slice(0, 7)) return `${Number(start.slice(-2))}–${dateParts(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return `${fmtDate(start)} – ${fmtDate(end, { year: true })}`;
}

const status = e => ['done', 'paid', 'complete', 'delivered'].includes(e.status)
  ? 'finished' : e.kind === 'task' && e.end < DEMO_TODAY ? 'late' : '';
const name = e => e.title.replace(/^Start: /, '');
const eventGroup = e => e.shared ? 'shared' : e.division;

function CalendarItem({ event, onOpen }) {
  return <button className={cx('calendar-item', `team-${eventGroup(event)}`, status(event))} onClick={() => onOpen(event)} type="button" title={name(event)}>
    <span className="event-dot" aria-hidden="true"/><span>{name(event)}</span>
  </button>;
}

function DayButton({ date, selected, month, scheduleWeek, events, onSelect }) {
  const today = date === DEMO_TODAY;
  const teams = scheduleWeek ? [] : [...new Set(events.map(eventGroup))];
  return <button className={cx('day-label', today && 'date-today')} type="button" onClick={() => onSelect(date)} aria-label={`Show ${fmtDate(date, { year: true })}${today ? ', demo today' : ''}`} aria-pressed={selected === date} aria-current={today ? 'date' : undefined}>
    {!month && <span className="day-name">{dateParts(date, { weekday: scheduleWeek ? 'narrow' : 'short' })}</span>}
    <strong>{Number(date.slice(-2))}</strong>
    {!scheduleWeek && <span className="day-markers" aria-hidden="true">{teams.map(d => <i className={`event-dot team-${d}`} key={d}/>)}</span>}
  </button>;
}

function WeekGrid({ date, events, compact, schedule, selected, onSelect, onOpen }) {
  const first = weekStart(date);
  const days = dayNames.map((_, i) => addDays(first, i));
  const spans = layoutWeekRanges(events, first);
  return <div className={cx('calendar-frame', 'week-frame', compact && 'frame-compact')}>
    <div className="week-head seven-cols">{days.map((day, i) => <div key={day} className={cx(i >= 5 && 'weekend', day === selected && 'selected-date')}>
      <DayButton date={day} selected={selected} scheduleWeek={schedule} events={schedule ? undefined : eventsOn(events, day)} onSelect={onSelect}/>
    </div>)}</div>
    {spans.length > 0 && <div className="week-ranges seven-cols" aria-label="Multi-day work">{spans.map(({ event, row, column, width }) => <button key={event.id} type="button" style={{ gridColumn: `${column} / span ${width}`, gridRow: row }} className={cx('range-event', `team-${eventGroup(event)}`, status(event))} onClick={() => onOpen(event)} title={`${name(event)} · ${fmtDate(event.date)}–${fmtDate(event.end)}`}>
      <span>{name(event)}</span>
    </button>)}</div>}
    <div className="week-events seven-cols">{days.map((day, i) => { const items = eventsOn(events, day).filter(e => e.date === e.end); const limit = compact ? 3 : 5; return <div key={day} className={cx('week-event-cell', i >= 5 && 'weekend')}>
      {items.slice(0, limit).map(e => <CalendarItem key={e.id} event={e} onOpen={onOpen}/>)}
      {items.length > limit && <button className="day-more" type="button" onClick={() => onSelect(day)}>+{items.length - limit} more</button>}
    </div>; })}</div>
  </div>;
}

function MonthGrid({ date, events, selected, onSelect, onOpen }) {
  const first = weekStart(monthStart(date));
  const length = Math.ceil(daysBetween(first, shiftMonth(date, 1)) / 7) * 7;
  const month = date.slice(0, 7);
  return <div className="calendar-frame month-frame">
    <div className="month-weekdays seven-cols">{dayNames.map(day => <span key={day}>{day}</span>)}</div>
    <div className="month-days seven-cols">{Array.from({ length }, (_, i) => {
      const day = addDays(first, i);
      const items = eventsOn(events, day);
      const startItems = items.filter(e => e.date === day);
      return <div className={cx('month-cell', i % 7 >= 5 && 'weekend', selected === day && 'selected-date', day.slice(0, 7) !== month && 'outside-month')} key={day}>
        <DayButton date={day} selected={selected} month events={items} onSelect={onSelect}/>
        <div className="month-items">{startItems.slice(0, 2).map(e => <CalendarItem key={e.id} event={e} onOpen={onOpen}/>)}{startItems.length > 2 && <button className="day-more" type="button" onClick={() => onSelect(day)}>+{startItems.length - 2} more</button>}</div>
      </div>;
    })}</div>
  </div>;
}

export function CalendarLegend({ team, hasShared } = {}) {
  const ids = team ? [team] : Object.keys(DIVISIONS);
  return <div className="calendar-legend" aria-label="Event colors">{ids.map(id => <span className={`team-${id}`} key={id}><i className="event-dot"/>{DIVISIONS[id].name}</span>)}{hasShared && <span className="team-shared"><i className="event-dot"/>Shared requests</span>}</div>;
}

function DateControls({ mode, onMove, onToday }) {
  return <div className="calendar-stepper"><Button variant="ghost" size="icon" icon={ChevronLeft} aria-label={`Previous ${mode}`} onClick={() => onMove(-1)}/><Button variant="ghost" size="sm" onClick={onToday}>Today</Button><Button variant="ghost" size="icon" icon={ChevronRight} aria-label={`Next ${mode}`} onClick={() => onMove(1)}/></div>;
}

function Agenda({ date, events, onOpen, className, projects }) {
  const shown = eventsOn(events, date);
  return <section className={cx('agenda-panel', className)} aria-label="Selected day schedule">
    <div className="agenda-heading"><h3>{dateParts(date, { weekday: 'long', day: 'numeric', month: 'short' })}</h3><span>{shown.length} {shown.length === 1 ? 'item' : 'items'}</span></div>
    {shown.length ? <ul className="agenda-list">{shown.map(e => <li key={e.id}><button className={cx('agenda-row', `team-${eventGroup(e)}`, status(e))} type="button" onClick={() => onOpen(e)}>
      <span className="event-dot" aria-hidden="true"/><span><strong>{name(e)}</strong><small>{e.shared ? 'Shared request' : DIVISIONS[e.division]?.name}{e.owner && ` · ${e.owner}`}{projects && ` · ${projects.find(p => p.id === e.projectId)?.name ?? ''}`}</small></span><ChevronRight className="agenda-chevron" size={16} aria-hidden="true"/>
    </button></li>)}</ul> : <p className="context-empty">Nothing scheduled.</p>}
  </section>;
}

export function WeekPreview({ events, onOpen, onCalendar }) {
  const [date, setDate] = useState(DEMO_TODAY);
  const [selected, setSelected] = useState(DEMO_TODAY);
  const [showAgenda, setShowAgenda] = useState(false);
  function select(iso) { setSelected(iso); setShowAgenda(true); }
  function go(iso) { setDate(iso); setSelected(iso); setShowAgenda(false); }
  return <Sheet className="week-preview sheet-pad" aria-labelledby="week-preview-heading">
    <div className="desk-section-head calendar-section-head"><div><h2 id="week-preview-heading">This week</h2><p>{weekLabel(date)}</p></div><DateControls mode="week" onMove={offset => go(addDays(date, offset * 7))} onToday={() => go(DEMO_TODAY)}/></div>
    <WeekGrid date={date} events={events} compact selected={selected} onSelect={select} onOpen={onOpen}/>
    <div className="calendar-foot"><CalendarLegend/><button className="text-button" type="button" onClick={() => onCalendar(selected)}>Open calendar <ArrowRight size={14}/></button></div>
    <Agenda date={selected} events={events} onOpen={onOpen} className={cx('overview-agenda', showAgenda && 'overview-agenda-revealed')}/>
  </Sheet>;
}

function ScheduleAgenda({ date, events, mode, onOpen, projects }) {
  const groups = [{ day: date, items: eventsOn(events, date) }];
  if (mode === 'week') {
    const last = addDays(weekStart(date), 6);
    for (let day = addDays(date, 1); day && day <= last; day = addDays(day, 1)) {
      // Ongoing work is already in the selected day; group later records by their start.
      const items = events.filter(e => e.date === day);
      if (items.length) groups.push({ day, items });
    }
  }
  const projectNames = new Map(projects.map(p => [p.id, p.name]));
  return <section className="schedule-agenda" aria-label="Schedule agenda" aria-live="polite">
    {groups.map(({ day, items }) => <div className="schedule-day" key={day}>
      <h2><time dateTime={day}>{day === DEMO_TODAY ? 'Today' : `${dateParts(day, { weekday: 'long' })}, ${fmtDate(day)}`}</time></h2>
      {items.length ? <ul className="agenda-list">{items.map(e => {
        const meta = [projectNames.get(e.projectId), e.shared ? 'Shared request' : DIVISIONS[e.division]?.name];
        if (e.end > e.date) meta.push(`${fmtDate(e.date)}–${fmtDate(e.end)}`);
        return <li key={e.id}><button className="schedule-row" type="button" onClick={() => onOpen(e)}>
          <span className="schedule-row-copy">
            <span className="schedule-row-title"><span>All day</span><strong>{name(e)}</strong></span>
            <small>{meta.filter(Boolean).join(' · ')}</small>
          </span>
          <ChevronRight size={16} aria-hidden="true"/>
        </button></li>;
      })}</ul> : <p className="schedule-empty">Nothing scheduled.</p>}
    </div>)}
  </section>;
}

export default function Calendar({ state, project, focus, team, onOpen, onNewTask, notify }) {
  const [date, setDate] = useState(focus?.date || DEMO_TODAY);
  const [mode, setMode] = useState('week');
  const [division, setDivision] = useState('all');
  const [acrossProjects, setAcrossProjects] = useState(false);
  const events = useMemo(() => {
    const items = calendarEvents(state, acrossProjects ? '' : project.id);
    // The role's records are already scoped, including both directions of shared requests.
    if (team) return items.map(e => e.kind === 'request' ? { ...e, shared: true } : e);
    return division === 'all' ? items : items.filter(e => e.division === division);
  }, [state, acrossProjects, project.id, division, team]);
  const scope = DIVISIONS[team || division]?.name || 'All teams';
  const first = weekStart(date);
  function move(offset) { setDate(mode === 'week' ? addDays(first, offset * 7) : shiftMonth(date, offset)); }
  function download() {
    const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = team ? `studio-desk-${team}.ics` : 'studio-desk.ics'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Calendar downloaded. Import the .ics file into your calendar app.');
  }
  const props = { date, events, selected: date, onSelect: setDate, onOpen };
  return <Sheet className="calendar-page sheet-pad" aria-label="Project calendar">
    <header className="schedule-header">
      <h1 id="page-title" className="schedule-title">{dateParts(date, { month: 'long', year: 'numeric' })}</h1>
      <p className="schedule-scope" aria-live="polite">
        <span>{scope}{acrossProjects && ' · All projects'}</span>
        {mode === 'week' && <><span aria-hidden="true">/</span><span>Week of {dateParts(first, { day: 'numeric', month: 'long' })}</span></>}
      </p>
      <details className="field-disclosure calendar-options">
        <summary title="Filters and export"><SlidersHorizontal size={18} aria-hidden="true"/>Filters and export</summary>
        <div className="field-disclosure-body">
          {!team && <Tabs items={divisionFilters} active={division} onChange={setDivision} label="Filter calendar by team"/>}
          <div className="calendar-options-actions">
            <label className="checkbox-label"><input type="checkbox" checked={acrossProjects} onChange={e => setAcrossProjects(e.target.checked)}/> All projects</label>
            <Button variant="ghost" icon={ArrowDownToLine} onClick={download}>Export .ics</Button>
          </div>
        </div>
      </details>
      <div className="calendar-toolbar">
        <DateControls mode={mode} onMove={move} onToday={() => setDate(DEMO_TODAY)}/>
        <Tabs items={viewModes} active={mode} onChange={setMode} label="Calendar view"/>
        {onNewTask && <Button className="schedule-new-task" variant="primary" icon={Plus} onClick={() => onNewTask()}>New task</Button>}
      </div>
    </header>
    <div className="calendar-layout">
      <div className="calendar-preview">
        {mode === 'week' ? <WeekGrid {...props} schedule/> : <MonthGrid {...props}/>}
        <div className="calendar-foot"><CalendarLegend team={team || (division !== 'all' ? division : undefined)} hasShared={team && events.some(e => e.shared)}/></div>
      </div>
      <ScheduleAgenda date={date} events={events} mode={mode} onOpen={onOpen} projects={state.projects}/>
    </div>
  </Sheet>;
}
