import { CalendarDays, ChevronLeft, ChevronRight, Ellipsis, House, Inbox, Sparkles } from 'lucide-react';
import { useId } from 'react';
import { bottomNavigation, routeHref, STUDIO_LEAD } from './access.js';
import { Field } from './ui.jsx';

export const teamDescriptions = { design: 'JRDS Design Studio', project: 'JRDS Project', production: 'PT. GFB' };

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

const dockIcons = { Home: House, Schedule: CalendarDays, Inbox, 'Ask AI': Sparkles };

export function BottomNav({ viewer, route }) {
  return <nav className="desk-dock" aria-label="Bottom navigation"><div className="desk-dock-inner">
    {bottomNavigation(viewer, route).map(({ label, href, active }) => {
      const Icon = dockIcons[label];
      return <a key={label} href={href} aria-current={active ? 'page' : undefined}>
        <span className="dock-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true"/></span>{label}
      </a>;
    })}
  </div></nav>;
}
