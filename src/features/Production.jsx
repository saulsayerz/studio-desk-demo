import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowRight, ChevronDown, Image, Plus, Search, X } from 'lucide-react';
import { Badge, Button, Empty, Field, FolioHead, Modal, OptionalFields, Sheet, cx } from '../ui.jsx';
import { routeHref, teamOwners } from '../access.js';
import { DEMO_TODAY, addDays, currency, fmtDate, uid } from '../model.js';
import { CATALOGUE } from './catalogue.js';
import './production.css';

const blankLine = () => ({ title: '', category: 'Custom', unit: 'unit', unitCost: '', quantity: 1, leadDays: 14, start: DEMO_TODAY, dimensions: '', material: '', supplier: '', owner: '', image: '' });
const lineTotal = row => Number(row.unitCost) * Number(row.quantity);
const libraryOrder = item => item.code === '001 CH' ? 0 : item.image ? 1 : 2;
const codeKey = value => String(value || '').toLowerCase().replace(/[\s-]/g, '');
const count = (n, label) => `${n} ${label}${Number(n) === 1 ? '' : 's'}`;
const libraryPage = { tab: 'library' };
const specPage = item => ({ ...libraryPage, item: item.id });
const boqLinePage = row => ({ tab: 'boq', id: row.id, kind: 'boq' });
const lineStatuses = { planned: 'Planned', 'in-progress': 'In progress', done: 'Done' };
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function BuildDate({ date, year = false }) {
  return date ? <time dateTime={date}>{fmtDate(date, { year })}</time> : '—';
}

function ProductArt({ item, className, eager = false, decorative = false }) {
  return <span className={cx('production-art', className)} aria-hidden={decorative || undefined}>
    {item?.image
      ? <img src={item.image} alt={decorative ? '' : item.imageAlt || `Photo for ${item.title}`} loading={eager ? 'eager' : 'lazy'}/>
      : <span className="production-art-empty"><Image size={19} aria-hidden="true"/>{!decorative && 'No photo'}</span>}
  </span>;
}

function RecordLink({ focus, children, ...props }) {
  return <a className="production-link" href={routeHref('production', focus)} {...props}>{children}<ArrowRight size={16} aria-hidden="true"/></a>;
}

function Workbench({ rows, total, specCount }) {
  const open = rows.filter(row => row.status !== 'done');
  const flags = open.filter(row => row.problem);
  const firstFlag = flags[0];
  const starts = open.filter(row => row.status === 'planned' && row.start).sort((a, b) => a.start.localeCompare(b.start));
  const next = starts.find(row => row.start >= DEMO_TODAY) || starts[0];

  return <>
    <FolioHead title="Production workbench" subtitle="Follow fabrication, review issues and reuse specifications."/>
    <Sheet className="production-workbench" title="Build queue"
      meta={rows.length ? `${count(open.length, 'open line')} · ${count(rows.length - open.length, 'completed line')}` : 'No builds on the BOQ yet'}>
      <ul className="production-ledger" role="list">
        <li className={cx('production-queue-row', firstFlag && 'production-queue-flagged')}>
          <p className={cx('production-queue-label', firstFlag && 'production-flag')}>
            {firstFlag && <AlertTriangle size={16} aria-hidden="true"/>} Needs attention{flags.length > 1 && ` (${flags.length})`}
          </p>
          <div className="production-queue-copy">
            {firstFlag ? <><h3>{firstFlag.title}</h3><p>{firstFlag.problem}</p></> : <p>No open build flags.</p>}
          </div>
          {firstFlag && <RecordLink focus={boqLinePage(firstFlag)}>Review flag</RecordLink>}
        </li>
        <li className="production-queue-row">
          <p className="production-queue-label">Next build</p>
          <div className="production-queue-copy">
            {next ? <><h3>{next.title}</h3><p>{next.start < DEMO_TODAY ? 'Start was due' : 'Starts'} <BuildDate date={next.start}/> · Finish <BuildDate date={next.end}/>{next.owner && ` · ${next.owner}`}</p></>
              : <p>No builds are waiting to start.</p>}
          </div>
          {next && <RecordLink focus={boqLinePage(next)}>View build line</RecordLink>}
        </li>
      </ul>
      <div className="production-workbench-paths">
        <div className="production-workbench-path">
          <p><strong>{currency(total)}</strong> across {count(rows.length, 'BOQ line')}. Review quantities, costs and lead times.</p>
          <RecordLink focus={{ tab: 'boq' }}>Open BOQ</RecordLink>
        </div>
        <div className="production-workbench-path">
          <p>Copy one of {count(specCount, 'saved specification')} into this project.</p>
          <RecordLink focus={libraryPage}>Browse Past builds</RecordLink>
        </div>
      </div>
    </Sheet>
  </>;
}

function Facts({ entries, className }) {
  return <dl className={cx('production-facts', className)}>
    {entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not specified'}</dd></div>)}
  </dl>;
}

function SpecDialog({ item, project, onClose, onAdd }) {
  const [quantity, setQuantity] = useState('1');
  const [start, setStart] = useState(DEMO_TODAY);
  const lineCost = Number(quantity) > 0 ? currency(lineTotal({ ...item, quantity })) : '—';
  return <Modal title={item.title} description="Past-build specification" className="production-dialog" onClose={onClose} wide>
    <div className={cx('production-spec', item.image && 'production-spec-illustrated')}>
      {item.image && <figure className="production-spec-figure">
        <ProductArt item={item} className="production-spec-art" eager/>
        {item.imageCredit && <figcaption>Reference: {item.imageCredit}. Not a photograph of this build.</figcaption>}
      </figure>}
      <div className="production-spec-copy">
        <p>{item.description}</p>
        <Facts entries={[
          ['Item code', item.code], ['Unit cost', `${currency(item.unitCost)} / ${item.unit}`],
          ['Lead time', count(item.leadDays, 'day')],
        ]}/>
      </div>
    </div>
    <div className="production-spec-copy-panel">
      <h3>Copy to {project.name}</h3>
      <form className="production-spec-form" onSubmit={event => {
        event.preventDefault();
        onAdd(item, { quantity, start });
      }}>
        <Field label="Quantity" required><input name="quantity" type="number" min="0.01" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} required/></Field>
        <Field label="Production start" required><input name="start" type="date" value={start} onChange={event => setStart(event.target.value)} required/></Field>
        <Button variant="primary" icon={Plus} type="submit">Add spec to BOQ</Button>
      </form>
      <p className="production-estimate"><span>Line estimate <strong>{lineCost}</strong></span><span>Estimated finish <strong><BuildDate date={start ? addDays(start, item.leadDays) : ''} year/></strong></span></p>
    </div>
    <OptionalFields label="Full specification and build history" className="production-spec-details">
      <Facts entries={[
        ['Dimensions', item.dimensions], ['Materials', item.material], ['Finish', item.finish],
        ['Supplier', item.supplier], ['Past project', item.pastProject],
        ['Build dates', item.historyStart && <><BuildDate date={item.historyStart}/> – <BuildDate date={item.historyEnd} year/></>],
      ]}/>
    </OptionalFields>
  </Modal>;
}

function PastBuilds({ library, focus, go, project, onAdd }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [localItem, setLocalItem] = useState(null);
  const searchId = useId();
  const searchRef = useRef(null);
  const categories = [...new Set(library.map(item => item.category).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const codeQuery = codeKey(q);
  const matches = library.filter(item => (!category || item.category === category) && (
    [item.code, item.title, item.category, item.material, item.supplier].filter(Boolean).join(' ').toLowerCase().includes(q)
    || (codeQuery && codeKey(item.code).includes(codeQuery))
  )).sort((a, b) => libraryOrder(a) - libraryOrder(b));
  const selected = library.find(item => item.id === (focus.item || localItem));

  function openSpec(event, item) {
    // Keep filters and scroll position for in-place browsing; the link still works in a new tab.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    setLocalItem(item.id);
  }

  function closeSpec() {
    setLocalItem(null);
    if (focus.item) go('production', focus.tab === 'library' ? libraryPage : {});
  }

  return <>
    <FolioHead title="Past builds" subtitle="Find a specification, check its details and copy it into the BOQ."/>
    <Sheet as="div" className="production-archive-tools">
      <div className="production-archive-search">
        <label htmlFor={searchId}>Search past builds</label>
        <div className="production-search-control">
          <Search size={18} aria-hidden="true"/>
          <input id={searchId} ref={searchRef} placeholder="Try 001 CH or a material" value={query} onChange={event => setQuery(event.target.value)}/>
          {query && <button type="button" className="production-search-clear" onClick={() => { setQuery(''); searchRef.current?.focus(); }} aria-label="Clear search"><X size={17} aria-hidden="true"/></button>}
        </div>
      </div>
      <Field label="Category" className="production-archive-category">
        <select value={category} onChange={event => setCategory(event.target.value)}>
          <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}
        </select>
      </Field>
      <p className="production-archive-count" aria-live="polite">{count(matches.length, 'specification')}</p>
    </Sheet>
    {matches.length ? <ul className="production-archive-grid" aria-label="Past-build specifications" role="list">
      {matches.map((item, index) => <li key={item.id} className={item.image ? undefined : 'production-archive-text-only'}>
        <a className="production-archive-row" href={routeHref('production', specPage(item))} onClick={event => openSpec(event, item)} aria-label={`View spec: ${item.title}`}>
          {item.image && <ProductArt item={item} className="production-archive-art" eager={index < 3}/>}
          <div className="production-archive-copy">
            <p className="production-meta">{[item.code, item.category].filter(Boolean).join(' · ')}</p>
            <h2>{item.title}</h2>
            {item.material && <p>{item.material}</p>}
            <p className="production-archive-cost"><strong>{currency(item.unitCost)}</strong> / {item.unit} · {count(item.leadDays, 'day')} lead</p>
          </div>
          <ArrowRight size={18} className="production-archive-cta" aria-hidden="true"/>
        </a>
      </li>)}
    </ul> : <Sheet title="Library results"><Empty title="No matching builds" description="Try a different code, material or category."
      action={<Button onClick={() => { setCategory(''); setQuery(''); searchRef.current?.focus(); }}>Clear filters</Button>}/></Sheet>}
    {selected && <SpecDialog key={selected.id} item={selected} project={project} onClose={closeSpec} onAdd={onAdd}/>}
  </>;
}

function LineForm({ initial, onSave, onClose, editing = false }) {
  const [line, setLine] = useState(initial);
  const [photoPending, setPhotoPending] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const set = (key, value) => setLine(current => ({ ...current, [key]: value }));

  async function pickPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    setPhotoError('');
    if (!imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setPhotoError('Choose a JPEG, PNG or WebP up to 5 MB.');
      return;
    }
    setPhotoPending(true);
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        set('image', canvas.toDataURL('image/jpeg', .76));
      } finally { bitmap.close(); }
    } catch { setPhotoError('This image could not be opened. Try another file.'); }
    finally { setPhotoPending(false); }
  }

  return <form className="production-modal-form" onSubmit={event => {
    event.preventDefault();
    if (photoPending || !line.title.trim() || !line.category.trim() || !line.unit.trim()) return;
    onSave({ ...line, title: line.title.trim(), category: line.category.trim(), unit: line.unit.trim(),
      quantity: Number(line.quantity), unitCost: Number(line.unitCost), leadDays: Number(line.leadDays), end: addDays(line.start, line.leadDays) });
  }}>
    <Field label="Item name" required><input autoFocus required pattern={'.*\\S.*'} maxLength={105} value={line.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Entry console"/></Field>
    <div className="form-grid">
      <Field label="Quantity" required><input type="number" min="0.01" step="any" required value={line.quantity} onChange={e => set('quantity', e.target.value)}/></Field>
      <Field label="Unit cost (IDR)" required><input type="number" min="0" required value={line.unitCost} onChange={e => set('unitCost', e.target.value)}/></Field>
    </div>
    <p className="production-estimate"><span>Line total <strong>{currency(lineTotal(line))}</strong></span><span>Estimated finish <strong><BuildDate date={addDays(line.start, line.leadDays)} year/></strong></span></p>
    <OptionalFields label="Timing, specifications and photo">
      <div className="form-grid">
        <Field label="Production start" required><input type="date" required value={line.start} onChange={e => set('start', e.target.value)}/></Field>
        <Field label="Lead time (days)" required><input type="number" min="0" max="1000" required value={line.leadDays} onChange={e => set('leadDays', e.target.value)}/></Field>
        <Field label="Category" required><input required pattern={'.*\\S.*'} value={line.category} onChange={e => set('category', e.target.value)}/></Field>
        <Field label="Unit" required><input required pattern={'.*\\S.*'} value={line.unit} onChange={e => set('unit', e.target.value)}/></Field>
        <Field label="Dimensions"><input placeholder="W × D × H" value={line.dimensions || ''} onChange={e => set('dimensions', e.target.value)}/></Field>
        <Field label="Materials"><input value={line.material || ''} onChange={e => set('material', e.target.value)}/></Field>
        <Field label="Supplier"><input value={line.supplier || ''} onChange={e => set('supplier', e.target.value)}/></Field>
        <Field label="Owner"><select value={line.owner || ''} onChange={e => set('owner', e.target.value)}>
          <option value="">Unassigned</option>{teamOwners('production', line.owner).map(person => <option key={person}>{person}</option>)}
        </select></Field>
      </div>
      <Field label="Build photo (optional)" hint="JPEG, PNG or WebP up to 5 MB. A small copy is saved in this browser.">
        <input type="file" accept={imageTypes.join(',')} disabled={photoPending} onChange={pickPhoto}/>
      </Field>
      {(photoPending || photoError) && <p className={cx('production-meta', photoError && 'production-flag')} role="status">{photoPending ? 'Preparing photo…' : photoError}</p>}
      {line.image && <div className="production-photo-preview">
        <ProductArt item={{ ...line, imageAlt: 'Local build photo preview' }} eager/>
        <Button onClick={() => { set('image', ''); setPhotoError(''); }} disabled={photoPending}>Remove photo</Button>
      </div>}
    </OptionalFields>
    <div className="form-actions"><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={editing ? undefined : Plus} type="submit" disabled={photoPending}>{editing ? 'Save changes' : 'Add to BOQ'}</Button></div>
  </form>;
}

function IssueDialog({ row, onClose, onSave }) {
  const [text, setText] = useState(row.problem || '');
  return <Modal title={row.problem ? 'Update production flag' : 'Flag a production issue'} description={row.title} className="production-dialog" onClose={onClose}>
    <form className="production-modal-form" onSubmit={event => {
      event.preventDefault();
      if (text.trim()) onSave(text.trim(), 'Production issue flagged');
    }}>
      <Field label="What needs attention?" required><textarea autoFocus rows="4" maxLength={400} required value={text} onChange={e => setText(e.target.value)} placeholder="e.g. Finish sample awaiting confirmation"/></Field>
      <div className="form-actions">
        {row.problem && <Button variant="ghost" onClick={() => onSave('', 'Production flag cleared')}>Clear flag</Button>}
        <Button onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" disabled={!text.trim()}>Save flag</Button>
      </div>
    </form>
  </Modal>;
}

function BoqLine({ row, art, savedSpec, expanded, onToggle, onStatus, onEdit, onIssue, onSaveSpec, targetRef }) {
  const detailsId = useId();
  return <li ref={targetRef} className={cx('production-boq-row', targetRef && 'production-boq-focused')}>
    <div className="production-boq-record">
      <div className="production-boq-identity">
        <ProductArt item={art} className="production-boq-art" decorative/>
        <div>
          <h2>{row.title}</h2>
          <p className="production-meta">{[row.code, row.category, row.owner].filter(Boolean).join(' · ')}</p>
          {row.problem && <p className="production-flag production-line-indicator"><AlertTriangle size={14} aria-hidden="true"/>Flagged</p>}
        </div>
      </div>
      <dl className="production-boq-summary">
        <div><dt>Line total</dt><dd><strong>{currency(lineTotal(row))}</strong><span>{row.quantity} {row.unit} × {currency(row.unitCost)}</span></dd></div>
        <div><dt>Finish</dt><dd><strong><BuildDate date={row.end}/></strong><span>Starts <BuildDate date={row.start}/></span></dd></div>
        <div><dt>Status</dt><dd><Badge tone={row.status === 'planned' ? 'neutral' : 'blue'}>{lineStatuses[row.status]}</Badge></dd></div>
      </dl>
      <button className="production-line-toggle" type="button" aria-expanded={expanded} aria-controls={detailsId} aria-label={`Details for ${row.title}`} onClick={onToggle}>
        Details <ChevronDown size={15} aria-hidden="true"/>
      </button>
    </div>
    <div className="production-line-details" id={detailsId} hidden={!expanded}>
      {expanded && <>
        {row.problem && <p className="production-line-issue production-flag"><AlertTriangle size={17} aria-hidden="true"/><span><strong>Flagged issue:</strong> {row.problem}</span></p>}
        <Facts entries={[
          ['Unit cost', `${currency(row.unitCost)} / ${row.unit}`], ['Lead time', count(row.leadDays, 'day')], ['Owner', row.owner || 'Unassigned'],
          ['Dimensions', row.dimensions], ['Materials', row.material], ['Finish', row.finish], ['Supplier', row.supplier], ['Source project', row.pastProject],
        ].filter(([, value]) => value)} className="production-line-facts"/>
        <div className="production-line-controls">
          <Field label="Status" className="production-status-field">
            <select aria-label={`Status for ${row.title}`} value={row.status} onChange={event => onStatus(event.target.value)}>
              {Object.entries(lineStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
          <div className="production-record-actions">
            <Button onClick={onEdit}>Edit line</Button><Button onClick={onIssue}>{row.problem ? 'Update flag' : 'Flag issue'}</Button>
            {savedSpec ? <a className="button button-secondary button-md" href={routeHref('production', specPage(savedSpec))}>View saved spec</a>
              : <Button onClick={onSaveSpec}>Save to library</Button>}
          </div>
        </div>
      </>}
    </div>
  </li>;
}

function downloadCsv(project, rows) {
  const cell = value => {
    const text = String(value ?? '');
    return `"${(/^[\s]*[=+\-@]/.test(text) && typeof value !== 'number' ? "'" + text : text).replaceAll('"', '""')}"`;
  };
  const header = 'Code,Item,Category,Unit,Quantity,Unit cost (IDR),Lead days,Start,ETA,Dimensions,Materials,Supplier,Owner,Status,Issue';
  const data = rows.map(row => [row.code, row.title, row.category, row.unit, row.quantity, row.unitCost, row.leadDays, row.start, row.end, row.dimensions, row.material, row.supplier, row.owner, row.status, row.problem].map(cell).join(','));
  const url = URL.createObjectURL(new Blob([[header, ...data].join('\n')], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-production.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function BillOfQuantities({ rows, total, library, project, focusId, update, onAdd, onSaveSpec }) {
  const [expandedId, setExpandedId] = useState(focusId || null);
  const [editor, setEditor] = useState(null);
  const [issueFor, setIssueFor] = useState(null);
  const targetRef = useRef(null);

  useEffect(() => {
    if (!focusId) return;
    let frame = requestAnimationFrame(() => {
      targetRef.current?.scrollIntoView({ block: 'nearest' });
      // Let the shell's route focus settle before focusing the linked record.
      frame = requestAnimationFrame(() => {
        const row = targetRef.current;
        if (row && (document.activeElement === document.body || document.activeElement === row.closest('main'))) {
          row.querySelector('.production-line-toggle')?.focus({ preventScroll: true });
        }
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusId]);

  function updateLine(row, changes, title) {
    update(draft => {
      const line = draft.boq.find(item => item.id === row.id);
      if (line) Object.assign(line, changes);
    }, { title, body: changes.title || row.title, division: 'production', itemId: row.id, kind: 'boq', tab: 'boq', recipient: changes.owner ?? row.owner });
  }

  return <>
    <FolioHead title="Bill of quantities" subtitle="Quantities, costs and estimated completion for this project."
      action={<Button variant="primary" icon={Plus} onClick={() => setEditor({ line: blankLine() })}>Add line</Button>}/>
    <Sheet className="production-boq-ledger" aria-labelledby="production-cost-heading">
      <div className="production-boq-tools">
        <div><h2 id="production-cost-heading">Project total</h2><p className="production-total"><strong>{currency(total)}</strong><span>{count(rows.length, 'line')}</span></p></div>
        {rows.length > 0 && <Button icon={ArrowDownToLine} onClick={() => downloadCsv(project, rows)}>Export BOQ</Button>}
      </div>
      {rows.length ? <ul className="production-ledger" aria-label="BOQ lines" role="list">
      {rows.map(row => {
        const source = library.find(item => item.id === row.catalogueId);
        const savedSpec = source || library.find(item => item.title.trim().toLowerCase() === row.title.trim().toLowerCase());
        return <BoqLine key={row.id} row={row} art={row.image ? row : source} savedSpec={savedSpec} expanded={expandedId === row.id}
          targetRef={focusId === row.id ? targetRef : undefined} onToggle={() => setExpandedId(current => current === row.id ? null : row.id)}
          onStatus={status => updateLine(row, { status }, 'Production status updated')}
          onEdit={() => setEditor({ line: row, editing: true })} onIssue={() => setIssueFor(row)} onSaveSpec={() => onSaveSpec(row)}/>;
      })}
      </ul> : <Empty title="No BOQ lines yet" description="Add a custom line or copy a specification from Past builds." action={<RecordLink focus={libraryPage}>Browse Past builds</RecordLink>}/>}
    </Sheet>
    {editor && <Modal title={editor.editing ? 'Edit production line' : 'Add a custom line'} description={editor.editing ? editor.line.title : undefined} className="production-dialog" onClose={() => setEditor(null)}>
      <LineForm initial={editor.line} editing={editor.editing} onClose={() => setEditor(null)} onSave={line => {
        if (editor.editing) updateLine(editor.line, line, 'Production line updated');
        else onAdd(line, line);
        setEditor(null);
      }}/>
    </Modal>}
    {issueFor && <IssueDialog row={issueFor} onClose={() => setIssueFor(null)} onSave={(problem, title) => {
      updateLine(issueFor, { problem }, title);
      setIssueFor(null);
    }}/>}
  </>;
}

export default function Production({ state, project, update, go, focus = {} }) {
  // Bare #production and older item links still open Past builds.
  const view = focus.tab === 'workbench' || focus.tab === 'boq' ? focus.tab : 'library';
  const rows = state.boq.filter(row => row.projectId === project.id);
  const library = [...state.catalogue, ...CATALOGUE];
  const total = rows.reduce((sum, row) => sum + lineTotal(row), 0);

  function addItem(item, values) {
    const start = values.start || DEMO_TODAY;
    const entry = { id: uid('boq'), projectId: project.id, catalogueId: item.id, code: item.code || '', title: item.title,
      category: item.category, unit: item.unit, unitCost: Number(item.unitCost), quantity: Number(values.quantity),
      leadDays: Number(item.leadDays), start, end: addDays(start, Number(item.leadDays)), status: 'planned', problem: '',
      dimensions: item.dimensions || '', material: item.material || '', supplier: item.supplier || '', owner: item.owner || '',
      pastProject: item.pastProject || '', finish: item.finish || '', image: item.imageCredit ? '' : item.image || '' };
    update(draft => { draft.boq.push(entry); }, { title: 'Added to BOQ', body: entry.title, division: 'production', kind: 'boq', itemId: entry.id, tab: 'boq', recipient: entry.owner });
    go('production', boqLinePage(entry));
  }

  function saveToLibrary(row) {
    const record = { id: uid('saved'), code: `NEW ${String(state.catalogue.length + 1).padStart(3, '0')}`, title: row.title,
      category: row.category || 'Furniture', unit: row.unit, unitCost: row.unitCost, leadDays: row.leadDays,
      dimensions: row.dimensions, material: row.material, finish: row.finish, supplier: row.supplier, owner: row.owner,
      pastProject: project.name, historyStart: row.start, historyEnd: row.end, description: `Saved from ${project.name}.`, image: row.image || '' };
    update(draft => { draft.catalogue.unshift(record); }, { title: 'Build saved to the catalogue', body: row.title, division: 'production' });
    go('production', specPage(record));
  }

  return <div className="production-page">
    {view === 'workbench' ? <Workbench rows={rows} total={total} specCount={library.length}/>
      : view === 'boq' ? <BillOfQuantities key={`${project.id}:${focus.id || ''}`} rows={rows} total={total} library={library} project={project}
        focusId={focus.id} update={update} onAdd={addItem} onSaveSpec={saveToLibrary}/>
       : <PastBuilds library={library} focus={focus} go={go} project={project} onAdd={addItem}/>}
  </div>;
}
