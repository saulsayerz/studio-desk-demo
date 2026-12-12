import { DIVISIONS, makeUpdate, REVIEWERS } from './model.js';

export const STUDIO_LEAD = REVIEWERS[0];
export const TEAM_MEMBERS = {
  design: ['Maya', 'Nico', 'Rae', 'Nadia'],
  project: ['Project manager', 'Dimas'],
  production: ['Alya'],
};
export const TEAM_SECTIONS = {
  design: [
    ['overview', 'Agreement & timeline'], ['contracts', 'Contracts'], ['tasks', 'Tasks'],
    ['invoices', 'Invoices'], ['meetings', 'Meeting notes'], ['requests', 'Team requests'],
  ],
  project: [
    ['overview', 'Site daybook'], ['sites', 'Sites'], ['vendors', 'Vendor schedule'],
    ['contracts', 'Contracts'], ['reports', 'Weekly reports'], ['payments', 'Payments'], ['requests', 'RFI / RFC'],
  ],
  production: [
    ['workbench', 'Workbench'], ['library', 'Past builds'], ['boq', 'Bill of quantities'], ['requests', 'Team requests'],
  ],
};

export const isDemoPersona = name => name === STUDIO_LEAD || Object.values(TEAM_MEMBERS).some(names => names.includes(name));
export const teamFor = name => name === STUDIO_LEAD ? null : Object.keys(TEAM_MEMBERS).find(team => TEAM_MEMBERS[team].includes(name)) || 'design';
export const workspaceHome = team => team ? { name: team, focus: { tab: 'home' } } : { name: 'home', focus: {} };
export const homeFor = viewer => workspaceHome(teamFor(viewer));
export const teamSection = (name, tab) => TEAM_SECTIONS[name]?.find(([id]) => id === tab)
  || TEAM_SECTIONS[name]?.find(([id]) => id === (name === 'production' ? 'library' : 'overview'));
export const sectionRoute = (team, tab) => ({ name: team, focus: tab === teamSection(team)?.[0] ? {} : { tab } });
export const requestSharedWith = (request, team) => request.from === team || request.to === team;
export const teamOwners = (team, current) => [...new Set([...TEAM_MEMBERS[team], current].filter(Boolean))];

export function routeHref(name, focus = {}) {
  const query = new URLSearchParams(focus).toString();
  return `#${name}${query ? `?${query}` : ''}`;
}

export function routeFor(viewer, route) {
  const team = teamFor(viewer);
  const shared = ['calendar', 'inbox', 'teams'];
  const allowed = team ? [team, ...shared] : ['home', 'overview', ...shared, ...Object.keys(DIVISIONS), 'assistant', 'checklist'];
  if (!allowed.includes(route.name)) return homeFor(viewer);
  if (Object.hasOwn(TEAM_SECTIONS, route.name) && route.focus.tab === 'home') {
    // A team home is an index, never a record deep link.
    return Object.keys(route.focus).length === 1 ? route : workspaceHome(route.name);
  }
  if (route.focus.tab && TEAM_SECTIONS[route.name] && !TEAM_SECTIONS[route.name].some(([id]) => id === route.focus.tab)) {
    return { name: route.name, focus: {} };
  }
  return route;
}

export function workspaceContext(viewer, route) {
  return teamFor(viewer) || (Object.hasOwn(TEAM_SECTIONS, route.name) ? route.name
    : Object.hasOwn(TEAM_SECTIONS, route.focus.from) ? route.focus.from : null);
}

export function bottomNavigation(viewer, requestedRoute) {
  const route = routeFor(viewer, requestedRoute);
  if (route.name === 'home') return [];
  const ownTeam = teamFor(viewer);
  const team = workspaceContext(viewer, route);
  const context = !ownTeam && team ? { from: team } : {};
  const home = workspaceHome(team);
  const onTeamHome = route.name === team && route.focus.tab === 'home';
  const section = route.name === 'calendar' ? 'Schedule' : route.name === 'inbox' || (route.focus.tab === 'requests' && route.focus.id) ? 'Inbox'
    : route.name === 'teams' || route.name === team ? 'Team' : 'Home';
  const destinations = [
    ['Home', routeHref(home.name, home.focus)], ['Schedule', routeHref('calendar', context)],
    ['Inbox', routeHref('inbox', context)], ['Team', routeHref('teams', context)],
  ];
  if (onTeamHome) return [destinations[1], destinations[3], destinations[2]].map(([label, href]) => ({ label, href }));
  return destinations.map(([label, href]) => ({ label, href, active: section === label }));
}

// These policies model team visibility in this browser demo, not authentication or server security.
const owned = {
  design: ['designContracts', 'meetings'],
  project: ['projectContracts', 'vendors', 'deliveries', 'reports'],
  production: ['boq', 'catalogue'],
};
const records = {
  task: ['tasks'], meeting: ['meetings'], invoice: ['invoices'], vendor: ['vendors'],
  delivery: ['deliveries'], contract: ['designContracts', 'projectContracts'], report: ['reports'],
  request: ['requests'], boq: ['boq'],
};
const byDivision = (row, team) => row.division === team;

export function visibleWorkspace(state) {
  const team = teamFor(state.viewer);
  if (!team) return state;
  // Project names and dates give shared context; the work underneath is scoped.
  const { version, viewer, selectedProject, projects, preferences } = state;
  const view = { version, viewer, selectedProject, projects, preferences };
  for (const [division, collections] of Object.entries(owned)) {
    for (const key of collections) view[key] = division === team ? state[key] : [];
  }
  view.tasks = state.tasks.filter(row => byDivision(row, team));
  view.invoices = state.invoices.filter(row => byDivision(row, team));
  view.requests = state.requests.filter(row => requestSharedWith(row, team));
  view.activity = state.activity.filter(entry => activityInScope(view, entry, team));
  return view;
}

export function visibleRecord(view, record) {
  if (Object.hasOwn(records, record.kind)) {
    return records[record.kind].some(key => view[key].some(row => row.id === record.itemId && (!record.projectId || row.projectId === record.projectId)));
  }
  return view.activity.some(entry => entry.id === record.id);
}

function activityInScope(view, entry, team) {
  return (entry.kind === 'request' || entry.division === team)
    && (!Object.hasOwn(records, entry.kind) || visibleRecord(view, entry));
}

function mergeRows(previous, next, accept = row => row) {
  const before = new Map(previous.map(row => [row.id, row]));
  const changes = new Map(), prepend = [], append = [];
  let passedExisting = false;
  for (const row of next) {
    const prior = before.get(row.id);
    const proposed = accept(row, prior);
    if (prior) {
      passedExisting = true;
      if (proposed) changes.set(row.id, proposed);
    } else if (proposed) (passedExisting ? append : prepend).push(proposed);
  }
  // A scoped edit is an upsert, never a replacement of the saved collections.
  return [...prepend, ...previous.map(row => changes.get(row.id) ?? row), ...append];
}

export function applyWorkspaceUpdate(state, recipe, notice, projectId) {
  const team = teamFor(state.viewer);
  if (!team) return makeUpdate(state, recipe, notice, projectId);
  const next = makeUpdate(visibleWorkspace(state), recipe, notice, projectId);
  const result = { ...state };
  for (const key of owned[team]) result[key] = mergeRows(state[key], next[key]);
  for (const key of ['tasks', 'invoices']) {
    result[key] = mergeRows(state[key], next[key], (row, prior) => {
      if (!byDivision(row, team) || (prior && !byDivision(prior, team))) return;
      if (key === 'tasks' && (!prior || prior.owner !== row.owner) && !TEAM_MEMBERS[team].includes(row.owner)) return;
      return row;
    });
  }
  result.requests = mergeRows(state.requests, next.requests, (row, prior) => {
    if (!prior) {
      if (row.from === team && row.to !== team && Object.hasOwn(DIVISIONS, row.to)
        && (!row.assignee || TEAM_MEMBERS[row.to].includes(row.assignee))) return row;
    } else if (prior.to === team && prior.status === 'open' && row.status === 'answered' && row.reply?.trim()) {
      return { ...prior, status: 'answered', reply: row.reply, decision: row.decision, answeredBy: state.viewer };
    }
  });
  const entry = notice && next.activity[0];
  if (entry && activityInScope(visibleWorkspace(result), entry, team)) result.activity = [entry, ...state.activity].slice(0, 45);
  return result;
}
