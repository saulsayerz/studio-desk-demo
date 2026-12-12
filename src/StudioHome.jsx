import { ArrowRight, ChevronDown } from 'lucide-react';
import { routeHref, workroomRoute } from './access.js';
import { DIVISIONS } from './model.js';
import './studio-home.css';

const entries = {
  design: { note: 'Client work & design reviews', elevation: 'M21 12h44v39H21z M36 23h43v38H36z' },
  project: { note: 'Sites, suppliers & reporting', elevation: 'M18 57h65M24 57V35h18V22h18V10h16v47 M31 45h8m11-13h7m10-11h6' },
  production: { note: 'Builds, quantities & costing', elevation: 'M19 58h63M26 51V20l11-9v39m9 1V20l11-9v39m9 1V20l11-9v39' },
};

export default function StudioHome({ project, viewer, onSettings }) {
  return <div className="studio-lobby">
    <header className="lobby-masthead">
      <div className="studio-wordmark"><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></div>
      <button type="button" className="lobby-role" aria-label={`Demo settings · ${viewer}`} title="Switch demo role" onClick={onSettings}>
        <span>{viewer}</span><ChevronDown size={15} aria-hidden="true"/>
      </button>
    </header>
    <div className="lobby-intro">
      <h1 id="page-title">Choose a workspace</h1>
      <p className="lobby-project"><span>Active project</span><strong>{project.name}</strong></p>
    </div>
    <nav className="studio-bays" aria-label="Team workspaces">
      {Object.entries(entries).map(([id, { note, elevation }]) => {
        const route = workroomRoute(id);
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
