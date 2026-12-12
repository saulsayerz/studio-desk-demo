import { CalendarRange, ClipboardList, FileChartColumnIncreasing, FileSignature, Hammer, Images, ListChecks, ListOrdered, MapPin, MessagesSquare, NotebookPen, Receipt, Wallet } from 'lucide-react';
import { routeHref, sectionRoute, STUDIO_LEAD, TEAM_SECTIONS, workspaceHome } from './access.js';
import { DeskRow, ProfileButton, ReturnLink, teamDescriptions } from './DeskNavigation.jsx';
import { DIVISIONS, getAlerts } from './model.js';
import { Badge } from './ui.jsx';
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

const pageIcons = {
  design: { tasks: ListChecks, meetings: NotebookPen, overview: CalendarRange, contracts: FileSignature, invoices: Receipt, requests: MessagesSquare },
  project: { overview: ClipboardList, sites: MapPin, vendors: CalendarRange, requests: MessagesSquare, reports: FileChartColumnIncreasing, contracts: FileSignature, payments: Wallet },
  production: { workbench: Hammer, library: Images, boq: ListOrdered, requests: MessagesSquare },
};

function pageContext(team, state, project) {
  if (team === 'design') {
    const taskAlert = getAlerts(state, project.id).find(alert => alert.kind === 'task' && alert.division === team);
    // New notes are appended, so the newest addition wins a same-day tie.
    const [meeting] = active(state.meetings, project).reverse().sort((a, b) => b.date.localeCompare(a.date));
    return {
      tasks: { status: taskAlert },
      meetings: { shortcut: meeting && { label: 'Latest note', description: `Latest note: ${meeting.title}`, id: meeting.id, kind: 'meeting' } },
    };
  }
  if (team === 'project') {
    const [request] = active(state.requests, project).filter(item => item.to === team && item.status === 'open').sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
    return { requests: { shortcut: request && { label: 'Reply', description: `Reply to site request: ${request.title}`, id: request.id, kind: 'request' } } };
  }
  const flagged = active(state.boq, project).filter(line => line.problem && line.status !== 'done').length;
  return flagged ? { workbench: { status: { label: `${flagged} flagged`, tone: 'amber' } } } : {};
}

export function TeamHome({ team, state, project, onSettings }) {
  const context = pageContext(team, state, project);
  return <div className="forma-home team-home">
    <header className="forma-home-header">
      {state.viewer === STUDIO_LEAD ? <ReturnLink to={workspaceHome()}>Studio Desk</ReturnLink> : <span className="studio-wordmark">Studio Desk</span>}
      <ProfileButton viewer={state.viewer} onClick={onSettings} menu/>
    </header>
    <div className="team-intro">
      <h1 id="page-title">{DIVISIONS[team].name}</h1>
      <p>{teamDescriptions[team]} · {project.name}</p>
    </div>
    <nav className="team-links" aria-label={`${DIVISIONS[team].name} pages`}>
      <ul className="team-directory" role="list">
        {TEAM_SECTIONS[team].map(([tab, title]) => {
          const route = sectionRoute(team, tab);
          const Icon = pageIcons[team][tab];
          const { status, shortcut } = context[tab] || {};
          return <li className="team-directory-item" key={tab}>
            <DeskRow href={routeHref(route.name, route.focus)} title={title}
              icon={<Icon className="team-page-icon" size={18} aria-hidden="true"/>}
              detail={status && <Badge tone={status.tone}>{status.label}</Badge>}/>
            {shortcut && <a className="team-shortcut" aria-label={shortcut.description}
              href={routeHref(route.name, { ...route.focus, id: shortcut.id, kind: shortcut.kind })}><span>{shortcut.label}</span></a>}
          </li>;
        })}
      </ul>
    </nav>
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
