import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown } from 'lucide-react';
import { routeHref, sectionRoute, STUDIO_LEAD, TEAM_SECTIONS, workspaceHome } from './access.js';
import { DIVISIONS } from './model.js';
import './studio-home.css';

const entries = {
  design: { note: 'Client work & design reviews', elevation: 'M21 12h44v39H21z M36 23h43v38H36z' },
  project: { note: 'Sites, suppliers & reporting', elevation: 'M18 57h65M24 57V35h18V22h18V10h16v47 M31 45h8m11-13h7m10-11h6' },
  production: { note: 'Builds, quantities & costing', elevation: 'M19 58h63M26 51V20l11-9v39m9 1V20l11-9v39m9 1V20l11-9v39' },
};

const pageNotes = {
  design: { overview: 'Plan stages from dates', contracts: 'Client agreements', tasks: 'Milestones and follow-ups', invoices: 'Dates and reminders', meetings: 'Notes and next steps', requests: 'Questions and replies' },
  project: { overview: 'Upcoming site work', sites: 'Project locations', vendors: 'Bookings and deliveries', contracts: 'Supplier agreements', reports: 'Drafts and approvals', payments: 'Supplier instalments', requests: 'Questions and confirmations' },
  production: { workbench: 'Builds and flags', library: 'Reusable specifications', boq: 'Quantities and costs', requests: 'Questions and replies' },
};

function HomeMasthead({ viewer, onSettings, showWorkspaceReturn }) {
  return <header className="lobby-masthead">
    {showWorkspaceReturn ? <a className="room-return" href={routeHref('home')}><ArrowLeft size={16} aria-hidden="true"/>All workspaces</a>
      : <div className="studio-wordmark"><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></div>}
    <button type="button" className="lobby-role" aria-label={`Demo settings · ${viewer}`} title="Switch demo role" aria-haspopup="dialog" onClick={onSettings}>
      <span>{viewer}</span><ChevronDown size={15} aria-hidden="true"/>
    </button>
  </header>;
}

function ProjectPicker({ projects, project, onProject, className }) {
  return <label className={`project-picker ${className}`}><span>Active project</span>
    <select value={project.id} onChange={event => onProject(event.target.value)}>
      {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>
  </label>;
}

export function TeamHome({ team, projects, project, viewer, onProject, onSettings, onTool, onPreview }) {
  const lead = viewer === STUDIO_LEAD;
  const toolFocus = lead ? { from: team } : {};
  return <div className="studio-lobby team-lobby">
    <HomeMasthead viewer={viewer} onSettings={onSettings} showWorkspaceReturn={lead}/>
    <div className="team-home-intro">
      <h1 id="page-title">{DIVISIONS[team].name} <span>Home</span></h1>
      <ProjectPicker className="team-project-picker" projects={projects} project={project} onProject={onProject}/>
    </div>
    <nav className={`team-tiles team-tiles-${team}`} aria-label={`${DIVISIONS[team].name} pages`}>
      {TEAM_SECTIONS[team].map(([id, label]) => {
        const route = sectionRoute(team, id);
        return <a key={id} className="team-tile" href={routeHref(route.name, route.focus)} aria-labelledby={`tile-${id}`} aria-describedby={`tile-${id}-note`}>
          <ArrowRight size={19} className="tile-arrow" aria-hidden="true"/>
          <span className="tile-copy"><strong id={`tile-${id}`}>{label}</strong><small id={`tile-${id}-note`}>{pageNotes[team][id]}</small></span>
        </a>;
      })}
    </nav>
    <details className="home-tools">
      <summary><CalendarDays size={18} aria-hidden="true"/><span>Calendar and tools</span><ChevronDown size={16} aria-hidden="true"/></summary>
      <div className="home-tool-links">
        <a href={routeHref('calendar', toolFocus)}>Calendar</a>
        <button type="button" onClick={() => onTool('search')}>Search records</button>
        <button type="button" onClick={() => onTool('newtask')}>New task</button>
        <button type="button" onClick={onPreview}>Preview notification</button>
        {lead && <>
          <a href={routeHref('overview', toolFocus)}>Studio overview</a>
          <a href={routeHref('checklist', toolFocus)}>Demo checklist</a>
          <a href={routeHref('assistant', toolFocus)}>Assistant preview</a>
        </>}
      </div>
    </details>
  </div>;
}

export default function StudioHome({ projects, project, viewer, onProject, onSettings }) {
  return <div className="studio-lobby">
    <HomeMasthead viewer={viewer} onSettings={onSettings}/>
    <div className="lobby-intro">
      <h1 id="page-title">Choose a workspace</h1>
      <ProjectPicker className="lobby-project" projects={projects} project={project} onProject={onProject}/>
    </div>
    <nav className="studio-bays" aria-label="Team workspaces">
      {Object.entries(entries).map(([id, { note, elevation }]) => {
        const route = workspaceHome(id);
        return <a className={`studio-bay bay-${id}`} href={routeHref(route.name, route.focus)} key={id}
          aria-labelledby={`bay-${id}`} aria-describedby={`bay-${id}-note`}>
          <svg className="bay-elevation" aria-hidden="true" focusable="false" viewBox="0 0 100 72" fill="none"><path d={elevation} vectorEffect="non-scaling-stroke"/></svg>
          <div className="bay-copy"><span className="bay-name" id={`bay-${id}`}>{DIVISIONS[id].name}</span><span className="bay-note" id={`bay-${id}-note`}>{note}</span></div>
          <ArrowRight className="bay-arrow" size={25} aria-hidden="true"/>
        </a>;
      })}
    </nav>
  </div>;
}
