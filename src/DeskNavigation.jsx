import { CalendarDays, ChevronLeft, ChevronRight, Ellipsis, House, Inbox, UsersRound } from 'lucide-react';
import { useId } from 'react';
import { bottomNavigation, routeHref, sectionRoute, STUDIO_LEAD, TEAM_SECTIONS, workspaceHome } from './access.js';
import { DIVISIONS } from './model.js';
import { Field, FolioHead } from './ui.jsx';

export const teamDescriptions = { design: 'JRDS Design Studio', project: 'JRDS Project', production: 'PT. GFB' };

const pageDescriptions = {
  design: { overview: 'Stages and dates from the agreement', contracts: 'Client agreements', tasks: 'Deadlines, owners and follow-up', invoices: 'Dates and reminders', meetings: 'Notes and next steps', requests: 'Questions and replies' },
  project: { overview: 'Upcoming site work', sites: 'Project locations', vendors: 'Bookings and deliveries', contracts: 'Supplier agreements', reports: 'Drafts and approvals', payments: 'Supplier instalments', requests: 'Questions and confirmations' },
  production: { workbench: 'Builds and flags', library: 'Reusable specifications', boq: 'Quantities and costs', requests: 'Questions and replies' },
};

export function ProfileButton({ viewer, onClick, menu }) {
  const initials = viewer === STUDIO_LEAD ? 'MP' : viewer.split(/\s+/).map(name => name[0]).slice(0, 2).join('').toUpperCase();
  return <button type="button" className={menu ? 'profile-menu' : 'profile-button'} aria-label={`Demo settings · ${viewer}`} aria-haspopup="dialog" onClick={onClick}>
    {menu ? <Ellipsis size={26} strokeWidth={2.8} aria-hidden="true"/> : initials}
  </button>;
}

export function ProjectPicker({ projects, project, onProject }) {
  return <Field label="Active project"><select value={project.id} onChange={event => onProject(event.target.value)}>
    {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select></Field>;
}

export function DeskRow({ href, title, detail, icon, className }) {
  const id = useId();
  return <a className={['forma-row', className].filter(Boolean).join(' ')} href={href} aria-labelledby={id} aria-describedby={detail ? `${id}-details` : undefined}>
    {icon}<span className="forma-row-copy"><strong id={id}>{title}</strong>{detail && <small id={`${id}-details`}>{detail}</small>}</span><ChevronRight className="forma-chevron" size={17} aria-hidden="true"/>
  </a>;
}

export function ReturnLink({ to, children }) {
  return <a className="room-return" href={routeHref(to.name, to.focus)}><ChevronLeft size={15} aria-hidden="true"/>{children}</a>;
}

const dockIcons = { Home: House, Schedule: CalendarDays, Inbox, Team: UsersRound };

export function BottomNav({ viewer, route, atTeamHome }) {
  const items = bottomNavigation(viewer, route);
  if (!items.length) return null;
  return <nav className={atTeamHome ? 'team-dock' : 'desk-dock'} aria-label="Bottom navigation"><div className="desk-dock-inner">
    {items.map(({ label, href, active }) => {
      const Icon = dockIcons[label];
      return <a key={label} href={href} aria-current={active ? 'page' : undefined}>
        {!atTeamHome && <span className="dock-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true"/></span>}{label}
      </a>;
    })}
  </div></nav>;
}

const teamWork = { design: 'Contracts, stages and invoices', project: 'Deliveries, requests and reports', production: 'Production dates, issues and BOQ' };

export function PageDirectory({ team, project, viewer }) {
  if (!team) return <div className="teams-directory">
    <FolioHead title="Teams" subtitle={`${project.name} / Shared project`}/>
    <nav className="forma-list teams-list" aria-label="Team directories">
      {Object.entries(teamDescriptions).map(([id, name]) => <DeskRow key={id} href={routeHref('teams', { from: id })} title={name} detail={teamWork[id]}/>)}
    </nav>
    <section className="teams-quick" aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title">Quick actions</h2>
      <DeskRow href={routeHref('design', { tab: 'meetings' })} title="Turn notes into tasks" detail="Review assignments before saving"/>
      <DeskRow href={routeHref('production')} title="Find furniture" detail="Search past builds by code or photo"/>
    </section>
  </div>;
  const home = workspaceHome(team);
  const name = DIVISIONS[team].name;
  return <div className="teams-directory">
    <FolioHead title={`${name} pages`} subtitle={`${project.name} / ${teamDescriptions[team]}`}/>
    <nav className="forma-list teams-list" aria-label={`${name} pages`}>
      <DeskRow href={routeHref(home.name, home.focus)} title={`${name} Home`} detail="Open the team’s priorities"/>
      {TEAM_SECTIONS[team].map(([id, title]) => {
        const route = sectionRoute(team, id);
        return <DeskRow key={id} href={routeHref(route.name, route.focus)} title={title} detail={pageDescriptions[team][id]}/>;
      })}
    </nav>
    {viewer === STUDIO_LEAD && <a className="folio-back" href={routeHref('teams')}><ChevronLeft size={16} aria-hidden="true"/>All teams</a>}
  </div>;
}
