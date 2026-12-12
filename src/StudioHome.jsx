import { ChevronDown } from 'lucide-react';
import { useRef } from 'react';
import { routeHref, sectionRoute, STUDIO_LEAD, workspaceHome } from './access.js';
import { DeskRow, ProfileButton, ReturnLink, TeamPageLinks, teamDescriptions } from './DeskNavigation.jsx';
import { DEMO_TODAY, DIVISIONS, fmtDate } from './model.js';
import './studio-home.css';

const teamIcons = {
  design: 'M7 33V3h42v37H32 M7 17h14V3 M5 44l32-31 8 8-32 31H5z M5 44l8 8 M31 19l8 8',
  project: 'M5 45h46 M9 45V17L34 4v41 M34 17l14 6v22 M16 45V29h11v16 M16 20l10-5',
  production: 'M9 7Q28 0 47 7l-5 21H14L9 7z M12 17q16-6 32 0 M14 28h28v6H14z M14 34l-3 14m31-14 3 14 M20 34v10m16-10v10',
};

function TeamIcon({ team }) {
  return <svg className="team-line-icon" viewBox="0 0 56 56" fill="none" aria-hidden="true" focusable="false"><path d={teamIcons[team]}/></svg>;
}

const active = (rows, project) => rows.filter(row => row.projectId === project.id);

function priorities(team, state, project) {
  if (team === 'design') {
    const [next] = active(state.tasks, project).filter(task => task.division === team && task.status !== 'done').sort((a, b) => a.due.localeCompare(b.due));
    const [meeting] = active(state.meetings, project).sort((a, b) => b.date.localeCompare(a.date));
    return [
      ['overview', 'Check deadlines', next ? `${project.name} · ${next.title}${next.due < DEMO_TODAY ? ' overdue' : ` due ${fmtDate(next.due)}`}` : `${project.name} · No open deadlines`],
      ['meetings', 'Assign tasks from notes', 'Review the meeting notes', meeting?.id, 'meeting'],
    ];
  }
  if (team === 'project') {
    const [request] = active(state.requests, project).filter(item => item.to === team && item.status === 'open').sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    return [
      ['requests', 'Answer a site request', `${project.name} · ${request?.title || 'Questions and replies'}`, request?.id],
      ['vendors', 'Check deliveries', 'Vendor schedule and payments'],
      ['reports', 'Send a weekly report', 'Update the office on site progress'],
    ];
  }
  const lines = active(state.boq, project);
  const flagged = lines.find(line => line.problem && line.status !== 'done');
  return [
    ['library', 'Find a past build', 'Search by photo or item code'],
    ['boq', 'Review the BOQ', lines.length ? `${project.name} · ${lines.length} ${lines.length === 1 ? 'build item' : 'build items'}` : `${project.name} · No build items yet`],
    ['workbench', 'Check production dates', flagged ? `${flagged.title} · Issue flagged` : 'Upcoming builds and finish dates'],
  ];
}

export function TeamHome({ team, state, project, onSettings }) {
  const pages = useRef(null);
  return <div className="forma-home team-home">
    <header className="forma-home-header">
      {state.viewer === STUDIO_LEAD ? <ReturnLink to={workspaceHome()}>Studio Desk</ReturnLink> : <span className="studio-wordmark">Studio Desk</span>}
      <ProfileButton viewer={state.viewer} onClick={onSettings} menu/>
    </header>
    <div className="team-intro">
      <h1 id="page-title">{DIVISIONS[team].name}</h1>
      <div className="team-intro-links">
        <p>{teamDescriptions[team]}</p>
        <button className="text-button" type="button" onClick={() => {
          pages.current?.focus({ preventScroll: true });
          pages.current?.scrollIntoView({ block: 'start' });
        }}>Browse work pages <ChevronDown size={15} aria-hidden="true"/></button>
      </div>
    </div>
    <nav className="forma-list team-priorities" aria-label={`${DIVISIONS[team].name} priorities`}>
      {priorities(team, state, project).map(([tab, title, detail, id, kind = 'request']) => {
        const route = sectionRoute(team, tab);
        return <DeskRow key={tab} href={routeHref(route.name, { ...route.focus, ...(id && { id, kind }) })} title={title} detail={detail}/>;
      })}
    </nav>
    <TeamPageLinks team={team} headingRef={pages}/>
  </div>;
}

export default function StudioHome({ viewer, onSettings }) {
  return <div className="forma-home studio-home">
    <header className="forma-home-header">
      <span className="studio-wordmark">Studio Desk</span><ProfileButton viewer={viewer} onClick={onSettings}/>
    </header>
    <div className="studio-intro">
      <h1 id="page-title">Good morning, Putu</h1>
      <p>Choose a team</p>
    </div>
    <nav className="forma-list team-picker" aria-label="Team workspaces">
      {Object.entries(teamDescriptions).map(([team, description]) => {
        const route = workspaceHome(team);
        return <DeskRow key={team} href={routeHref(route.name, route.focus)} title={DIVISIONS[team].name} detail={description} icon={<TeamIcon team={team}/>}/>;
      })}
    </nav>
  </div>;
}
