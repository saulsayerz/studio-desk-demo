import { useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, ChevronDown, ChevronUp, Plus, Search } from 'lucide-react';
import { TEAM_SECTIONS, routeHref, teamSection } from './access.js';
import { DIVISIONS } from './model.js';
import { Field, Modal, cx } from './ui.jsx';

function TeamGroups({ route, linksFor }) {
  const [expanded, setExpanded] = useState(route.name);
  return <div className="pages-group"><p className="pages-label">Teams</p>{Object.entries(DIVISIONS).map(([id, division]) => {
    const open = expanded === id;
    const Chevron = open ? ChevronUp : ChevronDown;
    return <div key={id}>
      <button type="button" className="page-link page-group-toggle" aria-expanded={open} aria-controls={`pages-${id}`}
        aria-labelledby={`pages-${id}-label`} aria-describedby={`pages-${id}-total`}
        onClick={() => setExpanded(open ? null : id)}>
        <span id={`pages-${id}-label`}>{division.name}</span><small id={`pages-${id}-total`}>{TEAM_SECTIONS[id].length} pages</small><Chevron size={16} aria-hidden="true"/>
      </button>
      <div className="page-group-links" id={`pages-${id}`} role="group" aria-label={`${division.name} sections`} hidden={!open}>
        {open && linksFor(id)}
      </div>
    </div>;
  })}</div>;
}

export default function WorkspacePages({ state, project, team, route, onClose, onNavigate, onProject, onTool, onPreview }) {
  const activeSection = teamSection(route.name, route.focus.tab)?.[0];
  const toolPage = ['assistant', 'checklist'].includes(route.name);

  function link(name, label, { focus, active, icon: Icon } = {}) {
    return <a key={focus?.tab || name} className={cx('page-link', active && 'page-link-active')}
      href={routeHref(name, focus)} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
      {Icon && <Icon size={16} aria-hidden="true"/>}<span>{label}</span>
    </a>;
  }

  function linksFor(name) {
    return TEAM_SECTIONS[name].map(([id, label]) => link(name, label, {
      focus: id === teamSection(name)?.[0] ? {} : { tab: id },
      active: route.name === name && activeSection === id,
    }));
  }

  return <Modal className="pages-drawer" title="Pages" closeLabel="Close pages" onClose={onClose}>
    <nav className="pages-nav" aria-label="Workspace navigation">
      {team ? <div className="pages-group"><p className="pages-label">{DIVISIONS[team].name}</p>{linksFor(team)}</div> : <TeamGroups route={route} linksFor={linksFor}/>}
      <div className="pages-group">
        {link('calendar', team ? `${DIVISIONS[team].name} calendar` : 'Calendar', { active: route.name === 'calendar', icon: CalendarDays })}
        {!team && link('overview', 'Studio overview', { active: route.name === 'overview' })}
        {!team && link('home', 'Workspaces', { icon: ArrowLeft })}
      </div>
      <div className="pages-group">
        <Field label="Active project" className="pages-project"><select value={project.id} onChange={e => onProject(e.target.value)}>{state.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      </div>
      <div className="pages-group">
        <details className="page-tools" open={toolPage || undefined}>
          <summary className="page-link page-group-toggle"><span>Tools</span><ChevronDown size={16} aria-hidden="true"/></summary>
          <div className="page-group-links">
            <button type="button" className="page-link" onClick={() => onTool('search')}><Search size={16} aria-hidden="true"/>Search records</button>
            <button type="button" className="page-link" onClick={() => onTool('newtask')}><Plus size={16} aria-hidden="true"/>New task</button>
            <button type="button" className="page-link" onClick={onPreview}><Bell size={16} aria-hidden="true"/>Preview notification</button>
            {!team && link('assistant', 'Assistant preview', { active: route.name === 'assistant' })}
            {!team && link('checklist', 'Demo checklist', { active: route.name === 'checklist' })}
          </div>
        </details>
      </div>
    </nav>
    <button type="button" className="pages-role" aria-label={`Demo settings · ${state.viewer}`} onClick={() => onTool('settings')}>
      <strong>{state.viewer}</strong><span>Switch demo role</span>
    </button>
  </Modal>;
}
