import { useState } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, ChevronDown, ChevronUp, ChevronsUpDown, ClipboardList, Factory, FileText, FolderOpen, House, ListChecks, MapPin, MessageSquare, NotebookPen, Package, PenTool, Settings2, Sparkles, Truck, Wallet, X } from 'lucide-react';
import { TEAM_SECTIONS, homeFor, routeHref, teamSection } from './access.js';
import { DIVISIONS } from './model.js';
import { Avatar, Button, cx } from './ui.jsx';

const teamIcons = { design: PenTool, project: ClipboardList, production: Factory };
const sectionIcons = { overview: House, contracts: FileText, tasks: ListChecks, invoices: Wallet, meetings: NotebookPen,
  requests: MessageSquare, sites: MapPin, vendors: Truck, reports: ClipboardList, payments: Wallet, library: BookOpen, boq: Package };

function sectionCount(state, project, team, section) {
  const key = { contracts: team === 'design' ? 'designContracts' : 'projectContracts', tasks: 'tasks', invoices: 'invoices',
    meetings: 'meetings', requests: 'requests', vendors: 'vendors', reports: 'reports', payments: 'invoices', boq: 'boq' }[section];
  if (!key) return null;
  return state[key].filter(row => row.projectId === project.id && (!row.division || row.division === team)
    && (section !== 'requests' || row.to === team && row.status === 'open')
    && (section !== 'payments' || row.status === 'pending')).length;
}

function TeamGroups({ route, linksFor }) {
  const [disclosure, setDisclosure] = useState(null);
  // A manual toggle stays in the menu; a new page reveals its own group again.
  const expandedTeam = disclosure?.route === route ? disclosure.team : route.name;

  return <div><p>Teams</p>{Object.entries(DIVISIONS).map(([name, { name: label }]) => {
    const Icon = teamIcons[name], expanded = expandedTeam === name;
    const Chevron = expanded ? ChevronUp : ChevronDown;
    const sectionsId = `sidebar-${name}-sections`;
    return <div className="nav-team" key={name}>
      <button type="button" className={cx('nav-item', 'nav-team-toggle', route.name === name && 'nav-team-current')}
        aria-controls={sectionsId} aria-expanded={expanded} aria-labelledby={`${sectionsId}-label`} aria-describedby={`${sectionsId}-total`}
        onClick={() => setDisclosure({ route, team: expanded ? null : name })}>
        <Icon size={17} aria-hidden="true"/><span id={`${sectionsId}-label`}>{label}</span>
        <span className="nav-team-meta"><span id={`${sectionsId}-total`}>{TEAM_SECTIONS[name].length} pages</span><Chevron size={13} aria-hidden="true"/></span>
      </button>
      <div className="nav-children" id={sectionsId} role="group" aria-label={`${label} sections`} hidden={!expanded}>{expanded && linksFor(name)}</div>
    </div>;
  })}</div>;
}

export default function Sidebar({ state, project, team, route, mobile, onClose, onProject, onSettings }) {
  const activeSection = teamSection(route.name, route.focus.tab)?.[0];
  const scopeLabel = team ? `${DIVISIONS[team].name} team` : 'Studio-wide view';
  const demoPage = route.name === 'assistant' || route.name === 'checklist';

  function link({ name, label, icon: Icon, section, count, active, extra }) {
    const topSection = section === TEAM_SECTIONS[name]?.[0]?.[0];
    return <a className={cx('nav-item', section && !team && 'nav-child', active && 'nav-active')}
      key={section || name} href={routeHref(name, section && !topSection ? { tab: section } : {})} aria-current={active ? 'page' : undefined} onClick={onClose}>
      {Icon && <Icon size={17} aria-hidden="true"/>}<span>{label}</span>
      {count > 0 && <span className="nav-count" aria-hidden="true">{count}</span>}{extra}
    </a>;
  }

  function linksFor(name) {
    return TEAM_SECTIONS[name].map(([id, label]) => link({ name, section: id, label, icon: team ? sectionIcons[id] : null,
      count: sectionCount(state, project, name, id), active: route.name === name && activeSection === id }));
  }

  return <aside className={cx('sidebar', mobile && 'sidebar-open')} id="workspace-sidebar" aria-label="Studio Desk sidebar">
    <div className="sidebar-top"><a className="brand" aria-label="Studio Desk home" href={routeHref(homeFor(state.viewer))} onClick={onClose}><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></a><Button className="close-mobile" size="icon" variant="ghost" aria-label="Close menu" icon={X} onClick={onClose}/></div>
    <label className="project-picker"><FolderOpen size={17} aria-hidden="true"/><select aria-label="Active project" value={project.id} onChange={e => onProject(e.target.value)}>{state.projects.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select><ChevronDown size={15} aria-hidden="true"/></label>
    <nav className="nav-groups" aria-label="Workspace navigation">
      {team ? <>
        <div><p>{DIVISIONS[team].name} workspace</p>{linksFor(team)}</div>
        <div>{link({ name: 'calendar', label: `${DIVISIONS[team].name} calendar`, icon: CalendarDays, active: route.name === 'calendar' })}</div>
      </> : <>
        <div>{link({ name: 'home', label: 'Workspaces', icon: ArrowLeft })}</div>
        <TeamGroups route={route} linksFor={linksFor}/>
        <div>{link({ name: 'overview', label: 'Studio overview', icon: House, active: route.name === 'overview' })}{link({ name: 'calendar', label: 'Calendar', icon: CalendarDays, active: route.name === 'calendar' })}</div>
        <div><details className="nav-tools" open={demoPage || undefined}>
          <summary className="nav-item nav-tools-summary"><Settings2 size={17} aria-hidden="true"/><span>Demo tools</span><ChevronDown className="nav-tools-chevron" size={13} aria-hidden="true"/></summary>
          <div className="nav-children">
            {link({ name: 'assistant', label: 'AI assistant', icon: Sparkles, active: route.name === 'assistant', extra: <span className="sidebar-phase">Preview</span> })}
            {link({ name: 'checklist', label: 'Demo checklist', icon: ListChecks, active: route.name === 'checklist' })}
          </div>
        </details></div>
      </>}
    </nav>
    <div className="sidebar-foot"><button type="button" className="viewer-button" title="Switch demo persona" aria-label={`Demo settings · ${state.viewer}, ${scopeLabel}`} onClick={onSettings}>
      <Avatar name={state.viewer}/><span><strong>{state.viewer}</strong><small>{scopeLabel}</small></span><ChevronsUpDown size={16} aria-hidden="true"/>
    </button></div>
  </aside>;
}
