const project = (id, name, client, location, reference, start, due, type) => ({ id, name, client, location, reference, start, due, type });
const task = (id, projectId, title, owner, start, due, status, division, note = '') => ({ id, projectId, title, owner, start, due, status, division, note });
const contract = (id, projectId, title, reference, start, end, status, note) => ({ id, projectId, title, reference, start, end, status, note });
const line = (id, catalogueId, title, category, unit, unitCost, quantity, leadDays, start, end, status, problem, owner) => ({ id, projectId: 'laras', catalogueId, title, category, unit, unitCost, quantity, leadDays, start, end, status, problem, owner });

export function initialState() {
  return {
    version: 1,
    selectedProject: 'laras',
    viewer: 'Studio lead',
    projects: [
      project('laras', 'Laras Residence', 'Laras family', 'Surabaya', 'SD–026', '2026-11-23', '2027-01-08', 'Residential'),
      project('sora', 'Sora Studio', 'Sora Creative', 'Bali', 'SD–027', '2026-12-03', '2027-01-22', 'Workplace'),
      project('nami', 'Nami Café', 'Nami Hospitality', 'Bandung', 'SD–028', '2026-12-14', '2027-02-02', 'Hospitality'),
    ],
    designContracts: [
      contract('d-laras', 'laras', 'Interior design agreement', 'DS-026-A', '2026-11-23', '2026-12-24', 'active', 'Concept, detailed drawings and the final design package.'),
      contract('d-sora', 'sora', 'Workplace design agreement', 'DS-027-A', '2026-12-03', '2027-01-06', 'active', 'Workplace concept and fit-out drawings.'),
    ],
    projectContracts: [
      { ...contract('p-laras', 'laras', 'Electrical works agreement', 'PR-026-A', '2026-12-07', '2027-01-08', 'active', 'Electrical first fix, fittings and final site checks.'), vendor: 'Arc Electrical' },
      contract('p-sora', 'sora', 'Site coordination agreement', 'PR-027-A', '2026-12-15', '2027-01-22', 'active', 'Vendor scheduling and fit-out delivery.'),
    ],
    tasks: [
      task('t-concept', 'laras', 'Confirm concept direction', 'Maya', '2026-12-10', '2026-12-14', 'in-progress', 'design', 'Follow up on client feedback on scheme B.'),
      task('t-review', 'laras', 'Client concept review', 'Rae', '2026-12-14', '2026-12-16', 'todo', 'design', 'Share the two design directions with the client.'),
      task('t-lighting', 'laras', 'Issue lighting drawings', 'Nico', '2026-12-14', '2026-12-18', 'in-progress', 'design', 'Check fixture schedule before issuing.'),
      task('t-measure', 'laras', 'Verify site measurements', 'Dimas', '2026-12-10', '2026-12-12', 'done', 'project', 'Measured dimensions are confirmed.'),
      task('t-handover', 'laras', 'Site measurement handoff', 'Dimas', '2026-12-14', '2026-12-15', 'todo', 'project', 'Send finish dimensions back to Design.'),
      task('t-punch', 'laras', 'Review site punch list', 'Dimas', '2026-12-17', '2026-12-19', 'todo', 'project'),
      task('t-qa', 'laras', 'Joinery quality check', 'Alya', '2026-12-19', '2026-12-21', 'todo', 'production'),
      task('t-sora', 'sora', 'Issue workspace plans', 'Nico', '2026-12-14', '2026-12-17', 'in-progress', 'design'),
      task('t-nami', 'nami', 'Review lighting references', 'Rae', '2026-12-15', '2026-12-18', 'todo', 'design'),
    ],
    invoices: [
      { id: 'inv-026', projectId: 'laras', title: 'Design milestone invoice', amount: 15500000, due: '2026-12-18', status: 'pending', division: 'design', owner: 'Nadia', note: 'Second payment after concept approval.' },
      { id: 'inv-027', projectId: 'laras', title: 'Design kickoff deposit', amount: 18000000, due: '2026-11-24', status: 'paid', division: 'design', owner: 'Nadia' },
      { id: 'pay-033', projectId: 'laras', title: 'Electrical works · balance', amount: 8500000, due: '2026-12-17', status: 'pending', division: 'project', owner: 'Dimas', vendor: 'Arc Electrical', contractId: 'p-laras' },
      { id: 'pay-032', projectId: 'laras', title: 'Electrical works · deposit', amount: 8500000, due: '2026-12-07', status: 'paid', division: 'project', owner: 'Dimas', vendor: 'Arc Electrical', contractId: 'p-laras' },
    ],
    meetings: [
      { id: 'meet-15', projectId: 'laras', title: 'Weekly design check-in', date: '2026-12-15', notes: 'Review concept with client and confirm lighting fixture samples.' },
    ],
    vendors: [
      { id: 'v-elec', projectId: 'laras', title: 'Electrical first fix', vendor: 'Arc Electrical', start: '2026-12-15', end: '2026-12-17', location: 'Level 1', status: 'scheduled', note: 'Allow exclusive access to the ceiling zone.' },
      { id: 'v-frame', projectId: 'laras', title: 'Ceiling framing', vendor: 'Linea Build', start: '2026-12-16', end: '2026-12-18', location: 'Level 1', status: 'scheduled', note: 'Confirm clear access before mobilization.' },
      { id: 'v-sample', projectId: 'laras', title: 'Stone sample delivery', vendor: 'Forma Stone', start: '2026-12-18', end: '2026-12-18', location: 'Workshop', status: 'scheduled' },
    ],
    deliveries: [
      { id: 'del-41', projectId: 'laras', vendor: 'Forma Stone', title: 'Kitchen worktop slabs', due: '2026-12-18', status: 'pending', note: 'Confirm truck arrival and unloading slot.', owner: 'Dimas', reminderDays: 3 },
      { id: 'del-42', projectId: 'laras', vendor: 'Forma Stone', title: 'Bathroom stone samples', due: '2026-12-19', status: 'confirmed', note: 'Sample finish approved.', owner: 'Dimas', reminderDays: 3 },
      { id: 'del-43', projectId: 'laras', vendor: 'Linea Build', title: 'Acoustic backing panels', due: '2026-12-21', status: 'pending', owner: 'Rae', reminderDays: 3 },
    ],
    reports: [
      { id: 'report-50', projectId: 'laras', title: 'Site report · Week 50', date: '2026-12-11', progress: 38, summary: 'Site measurement completed. Electrical first fix is next; confirm veneer finish with Design.', status: 'published', reviewStatus: 'approved', reviewedBy: 'Project manager' },
      { id: 'report-51', projectId: 'laras', title: 'Site report · Week 51', date: '2026-12-18', progress: 52, summary: 'Draft: coordinate the Level 1 booking conflict and confirm the ceiling sequence.', status: 'draft' },
    ],
    requests: [
      { id: 'req-024', number: 'RFI-024', projectId: 'laras', type: 'RFI', from: 'project', to: 'design', title: 'Confirm oak veneer finish', detail: 'The vendor needs the finish code before cutting the cabinet panels. Please confirm whether to use natural or smoked oak.', status: 'open', reply: '', date: '2026-12-14', due: '2026-12-16' },
      { id: 'req-025', number: 'RFC-025', projectId: 'laras', type: 'RFC', from: 'production', to: 'project', title: 'Confirm revised wall panel install', detail: 'Can the site team confirm installation one day later to allow extra workshop finishing time?', status: 'open', reply: '', date: '2026-12-15', due: '2026-12-18' },
      { id: 'req-021', number: 'RFI-021', projectId: 'laras', type: 'RFI', from: 'production', to: 'design', title: 'Verify bench depth', detail: 'Confirm whether the built-in bench should be 450 mm deep.', status: 'answered', reply: 'Use 450 mm to the finished front face.', date: '2026-12-10', due: '2026-12-11' },
    ],
    boq: [
      line('b-oak', 'oak-cabinet', 'Oak wall cabinet', 'Joinery', 'unit', 7250000, 2, 6, '2026-12-15', '2026-12-21', 'in-progress', 'Waiting for Design to confirm the veneer finish.', 'Alya'),
      line('b-linen', 'linen-bench', 'Linen entry bench', 'Furniture', 'unit', 3850000, 1, 4, '2026-12-16', '2026-12-20', 'planned', '', 'Rae'),
      line('b-panel', 'wall-panel', 'Fluted oak wall panel', 'Wall finish', 'm²', 1280000, 8, 5, '2026-12-18', '2026-12-23', 'planned', '', 'Alya'),
    ],
    catalogue: [],
    activity: [
      { id: 'act-1', projectId: 'laras', division: 'project', title: 'Site measurements confirmed', body: 'Dimas marked Verify site measurements as Done.', date: '2026-12-15', label: 'Team update', tone: 'blue', kind: 'task', itemId: 't-measure', tab: 'tasks' },
      { id: 'act-2', projectId: 'laras', division: 'design', title: 'Finish confirmation requested', body: 'RFI-024 was routed from Project to Design.', date: '2026-12-14', label: 'Request', tone: 'purple', kind: 'request', itemId: 'req-024', tab: 'requests' },
    ],
    seen: [],
    seenByInbox: {},
    preferences: { remindBefore: 3, updates: true, invoices: true },
  };
}
