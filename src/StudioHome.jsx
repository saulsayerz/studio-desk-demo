import { ArrowRight, ChevronDown } from 'lucide-react';
import { routeHref } from './access.js';
import { DIVISIONS } from './model.js';
import './studio-home.css';

const entries = [
  ['design', 'Contracts, design tasks and reviews.'],
  ['project', 'Site schedules, suppliers and reports.'],
  ['production', 'Build catalogue, quantities and costs.'],
];

export default function StudioHome({ project, viewer, onSettings }) {
  return <div className="studio-index">
    <header className="studio-index-masthead">
      <div className="brand studio-index-brand"><img src={`${import.meta.env.BASE_URL}mark.svg`} alt=""/><span>Studio Desk</span></div>
      <button type="button" className="studio-index-role" aria-label={`Demo settings · ${viewer}`} title="Switch demo role" onClick={onSettings}>
        <span>{viewer}</span><ChevronDown size={15} aria-hidden="true"/>
      </button>
    </header>
    <div className="studio-index-layout">
      <div className="studio-index-title">
        <h1>Workspaces</h1>
        <div className="studio-index-project">
          <p className="studio-index-caption">Active project</p>
          <p className="studio-index-job">{project.name}</p>
          <p className="studio-index-reference">{project.reference} <span aria-hidden="true">/</span> {project.location}</p>
        </div>
      </div>
      <nav className="studio-index-directory" aria-label="Team workspaces">
        <div className="studio-index-key studio-index-caption" aria-hidden="true"><span>No.</span><span>Team</span></div>
        <ol className="studio-index-rows">
          {entries.map(([id, description], i) => <li key={id}>
            <a href={routeHref(id)} aria-labelledby={`index-${id}`} aria-describedby={`index-${id}-detail`}>
              <span className="studio-index-number" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <span className="studio-index-copy"><span className="studio-index-name" id={`index-${id}`}>{DIVISIONS[id].name}</span><span className="studio-index-description" id={`index-${id}-detail`}>{description}</span></span>
              <ArrowRight className="studio-index-arrow" size={24} aria-hidden="true"/>
            </a>
          </li>)}
        </ol>
      </nav>
    </div>
  </div>;
}
