import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, Check, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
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
const copyPage = item => ({ tab: 'boq', item: item.id });
const boqLinePage = row => ({ tab: 'boq', id: row.id, kind: 'boq' });
const buildUnit = item => item.id === 'chair-001' || item.catalogueId === 'chair-001' ? 'chair' : item.unit;
const buildCount = (item, quantity) => {
  const unit = buildUnit(item);
  return unit === 'chair' || unit === 'unit' ? count(quantity, unit) : `${quantity} ${unit}`;
};
const lineStatuses = { planned: 'Planned', 'in-progress': 'In progress', done: 'Done' };
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function BuildDate({ date, year = false }) {
  return date ? <time dateTime={date}>{fmtDate(date, { year })}</time> : '—';
}

function ProductArt({ item, className, eager = false, decorative = false }) {
  if (!item?.image) return null;
  return <span className={cx('production-art', className)}>
    <img src={item.image} alt={decorative ? '' : item.imageAlt || `Photo for ${item.title}`} loading={eager ? 'eager' : 'lazy'}/>
  </span>;
}

function RecordChevron() {
  return <ChevronRight className="production-chevron" size={19} aria-hidden="true"/>;
}

function QueueRow({ title, detail, focus }) {
  const copy = <div className="production-record-copy">
    <h2 className="production-record-title">{title}</h2>
    <p>{detail}</p>
  </div>;
  return <li>{focus
    ? <a className="production-queue-row production-record-link" href={routeHref('production', focus)}>{copy}<RecordChevron/></a>
    : <div className="production-queue-row">{copy}</div>}
  </li>;
}

function Workbench({ rows, total, specCount, project }) {
  const open = rows.filter(row => row.status !== 'done');
  const flags = open.filter(row => row.problem);
  const firstFlag = flags[0];
  const starts = open.filter(row => row.status === 'planned' && row.start).sort((a, b) => a.start.localeCompare(b.start));
  const next = starts.find(row => row.start >= DEMO_TODAY) || starts[0];

  return <>
    <FolioHead title="Production" subtitle={`${project.name} / Workshop`}/>
    {firstFlag ? <section className="production-workshop-alert" aria-labelledby="production-flag-heading">
      <p className="production-alert-label">{flags.length > 1 ? count(flags.length, 'flagged build') : 'Flagged build'}</p>
      <h2 id="production-flag-heading">{firstFlag.title}</h2>
      <p>{firstFlag.problem}</p>
      <p>Starts <BuildDate date={firstFlag.start}/> · Finish <BuildDate date={firstFlag.end}/></p>
      <a className="button button-primary button-md production-cta" href={routeHref('production', boqLinePage(firstFlag))}>Review flag</a>
    </section> : <p className="production-queue-clear">No open build flags.</p>}
    <ul className="production-ledger production-workbench" aria-label="Build queue and records" role="list">
      <QueueRow title="Furniture catalogue" focus={libraryPage} detail={`Reuse a past build · ${count(specCount, 'saved specification')}`}/>
      <QueueRow title="Bill of quantities" focus={{ tab: 'boq' }} detail={<><strong>{currency(total)}</strong> · {count(open.length, 'open line')} · {rows.length - open.length} completed</>}/>
      <QueueRow title="Next build" focus={next && boqLinePage(next)}
        detail={next ? <><strong>{next.title}</strong> · {next.start < DEMO_TODAY ? 'Start was due' : 'Starts'} <BuildDate date={next.start}/> · Finish <BuildDate date={next.end}/>{next.owner && ` · ${next.owner}`}</> : 'No builds are waiting to start.'}/>
    </ul>
  </>;
}

function Facts({ entries, className }) {
  return <dl className={cx('production-facts', className)}>
    {entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not specified'}</dd></div>)}
  </dl>;
}

function SpecPreview({ item, project, previewRef }) {
  const titleId = useId();
  return <section ref={previewRef} tabIndex={-1} aria-labelledby={titleId} className={cx('production-spec', item.image && 'production-spec-illustrated')}>
    {item.image && <figure className="production-spec-figure">
      <ProductArt item={item} className="production-spec-art" eager/>
      {item.imageCredit && <figcaption>Reference photo: {item.imageCredit}. Not a photograph of this build.</figcaption>}
    </figure>}
    <div className="production-spec-copy">
      <h2 id={titleId}>{item.title}</h2>
      <p>{[item.material, item.dimensions].filter(Boolean).join(' · ') || item.category}</p>
      {item.pastProject && <p className="production-spec-project">Last built for {item.pastProject}</p>}
      <p className="production-spec-price"><strong>{currency(item.unitCost)} / {item.unit}</strong> <span aria-hidden="true">·</span> <strong>{count(item.leadDays, 'day')} lead</strong></p>
      <a className="button button-primary button-md production-cta" href={routeHref('production', copyPage(item))}>Use in {project.name} BOQ</a>
      <OptionalFields label="Full specification and build history" className="production-spec-details">
        {item.description && <p className="production-meta">{item.description}</p>}
        <Facts entries={[
          ['Item code', item.code], ['Category', item.category], ['Dimensions', item.dimensions], ['Materials', item.material],
          ['Finish', item.finish], ['Supplier', item.supplier], ['Past project', item.pastProject],
          ['Build dates', item.historyStart && <><BuildDate date={item.historyStart}/> – <BuildDate date={item.historyEnd} year/></>],
        ]}/>
      </OptionalFields>
    </div>
  </section>;
}

function CopySpec({ item, project, onAdd }) {
  const [quantity, setQuantity] = useState('1');
  const [start, setStart] = useState(DEMO_TODAY);
  const validQuantity = Number.isFinite(Number(quantity)) && Number(quantity) >= .01;
  const lineCost = validQuantity ? currency(lineTotal({ ...item, quantity })) : '—';

  return <>
    <FolioHead title={`${project.name} BOQ`} subtitle={`Details copied from ${item.code || item.title}`}/>
    <form className="production-copy-form" onSubmit={event => {
      event.preventDefault();
      if (validQuantity && start) onAdd(item, { quantity, start });
    }}>
      <div className="production-copy-field">
        <p className="field-label">{item.title}{item.material && ` · ${item.material}`}</p>
        <p className="production-copy-readout">{[item.dimensions, item.supplier].filter(Boolean).join(' / ') || 'No dimensions or supplier saved'}</p>
      </div>
      <div className="production-copy-amounts">
        <Field label="Quantity" required>
          <input name="quantity" type="number" inputMode="decimal" min="0.01" step="any" value={quantity} onChange={event => setQuantity(event.target.value)} required/>
        </Field>
        <div className="production-copy-field">
          <p className="field-label">Estimated cost per {buildUnit(item)}</p>
          <p className="production-copy-readout">{currency(item.unitCost)}</p>
        </div>
      </div>
      <div className="production-copy-estimate">
        <p>Estimated total</p>
        <strong>{lineCost}</strong>
        <p>{count(item.leadDays, 'day')}{start && <> · <BuildDate date={start}/> – <BuildDate date={addDays(start, item.leadDays)}/></>}</p>
      </div>
      <Button className="production-cta" variant="primary" type="submit">
        {validQuantity ? `Add ${buildCount(item, quantity)} to BOQ` : 'Add spec to BOQ'}
      </Button>
      <OptionalFields label="Production date and copied fields">
        <Field label="Production start" required><input name="start" type="date" value={start} onChange={event => setStart(event.target.value)} required/></Field>
        <Facts entries={[
          ['Category', item.category], ['Unit', item.unit], ['Dimensions', item.dimensions], ['Materials', item.material],
          ['Finish', item.finish], ['Supplier', item.supplier], ['Owner', item.owner || 'Unassigned'],
        ]}/>
      </OptionalFields>
      <a className="folio-back" href={routeHref('production', specPage(item))}><ChevronLeft size={15} aria-hidden="true"/>Back to Past builds</a>
    </form>
  </>;
}

function BoqAdded({ row, project }) {
  return <section className="production-confirmation" aria-labelledby="page-title">
    <FolioHead title={`${buildCount(row, row.quantity)} added`} subtitle={`${project.name} BOQ · ${currency(lineTotal(row))}`}/>
    <span className="production-confirmation-mark" aria-hidden="true"><Check size={34} strokeWidth={2.5}/></span>
    <a className="button button-primary button-md production-cta" href={routeHref('production', boqLinePage(row))}>Done</a>
  </section>;
}

function PastBuilds({ library, focus, project }) {
  const [query, setQuery] = useState(() => library.find(item => item.id === focus.item)?.code || '');
  const [category, setCategory] = useState('');
  const [localItem, setLocalItem] = useState(null);
  const searchId = useId();
  const searchRef = useRef(null);
  const previewRef = useRef(null);
  const categories = [...new Set(library.map(item => item.category).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const codeQuery = codeKey(q);
  const matches = library.filter(item => (!category || item.category === category) && (
    [item.code, item.title, item.category, item.material, item.supplier].filter(Boolean).join(' ').toLowerCase().includes(q)
    || (codeQuery && codeKey(item.code).includes(codeQuery))
  )).sort((a, b) => libraryOrder(a) - libraryOrder(b));
  const selected = matches.find(item => item.id === (localItem || focus.item)) || matches[0];
  const otherMatches = matches.filter(item => item.id !== selected?.id);
  const showResults = otherMatches.length > 0 || category || !selected;

  useEffect(() => {
    if (!localItem) return;
    previewRef.current?.focus({ preventScroll: true });
    previewRef.current?.scrollIntoView({ block: 'start' });
  }, [localItem]);

  function openSpec(event, item) {
    // Keep the current filters when choosing a different preview. Modified clicks retain the deep link.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    setLocalItem(item.id);
  }

  function updateQuery(value) {
    setQuery(value);
    setLocalItem(null);
  }

  return <>
    <FolioHead title="Past builds" subtitle="Choose a photo to reuse its specifications."/>
    <div className="production-archive-search" role="search" aria-label="Past builds">
      <label className="sr-only" htmlFor={searchId}>Search past builds</label>
      <div className="production-search-control">
        <input id={searchId} ref={searchRef} type="search" placeholder="Try 001 CH or a material" value={query} onChange={event => updateQuery(event.target.value)}/>
        {query && <button type="button" className="production-search-clear" onClick={() => { updateQuery(''); searchRef.current?.focus(); }} aria-label="Clear search"><X size={17} aria-hidden="true"/></button>}
      </div>
    </div>
    {selected && <SpecPreview key={selected.id} item={selected} project={project} previewRef={previewRef}/>}
    <div className={cx('production-archive-tools', !showResults && 'production-archive-tools-quiet')}>
      <div>
        {showResults && <h2>{otherMatches.length ? 'More past builds' : 'Library results'}</h2>}
        <p className={cx('production-archive-count', !showResults && 'sr-only')} aria-live="polite">{count(matches.length, 'specification')}</p>
      </div>
      {showResults && <Field label="Category" className="production-archive-category">
        <select aria-label="Filter by category" value={category} onChange={event => { setCategory(event.target.value); setLocalItem(null); }}>
          <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}
        </select>
      </Field>}
    </div>
    {otherMatches.length > 0 && <ul className="production-ledger" aria-label="More past-build specifications" role="list">
      {otherMatches.map((item, index) => <li key={item.id}>
        <a className={cx('production-archive-row production-record-link', item.image && 'production-archive-illustrated')}
          href={routeHref('production', specPage(item))} onClick={event => openSpec(event, item)} aria-label={`View spec: ${item.title}`}>
          <ProductArt item={item} className="production-archive-art" eager={index < 3}/>
          <div className="production-archive-copy">
            <h2 className="production-record-title">{item.title}</h2>
            <p className="production-meta">{[item.code, item.category].filter(Boolean).join(' · ')}</p>
            {item.material && <p className="production-meta">{item.material}</p>}
          </div>
          <p className="production-archive-cost"><strong>{currency(item.unitCost)}</strong> / {item.unit}<span> · {count(item.leadDays, 'day')} lead</span></p>
          <RecordChevron/>
        </a>
      </li>)}
    </ul>}
    {!selected && <Empty title="No matching builds" description="Try a different code, material or category."
      action={<Button onClick={() => { setCategory(''); updateQuery(''); searchRef.current?.focus(); }}>Clear filters</Button>}/>}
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
          <h2 className="production-record-title">{row.title}</h2>
          <p className="production-meta">{[row.code, row.category, row.owner].filter(Boolean).join(' · ')}</p>
          {row.problem && <p className="production-flag production-line-indicator"><AlertTriangle size={14} aria-hidden="true"/>Flagged</p>}
        </div>
      </div>
      <dl className="production-boq-summary">
        <div><dt>Line total</dt><dd><strong>{currency(lineTotal(row))}</strong><span>{row.quantity} {row.unit} × {currency(row.unitCost)}</span></dd></div>
        <div><dt>Finish</dt><dd><strong><BuildDate date={row.end}/></strong><span>Starts <BuildDate date={row.start}/></span></dd></div>
        <div><dt>Status</dt><dd><Badge tone={row.status === 'planned' ? 'neutral' : row.status === 'done' ? 'green' : 'blue'}>{lineStatuses[row.status]}</Badge></dd></div>
      </dl>
      <button className="production-line-toggle" type="button" aria-expanded={expanded} aria-controls={detailsId} aria-label={`Details for ${row.title}`} onClick={onToggle}>
        <RecordChevron/>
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
      action={<>
        <Button variant="primary" icon={Plus} onClick={() => setEditor({ line: blankLine() })}>Add line</Button>
        {rows.length > 0 && <Button icon={ArrowDownToLine} onClick={() => downloadCsv(project, rows)}>Export BOQ</Button>}
      </>}/>
    <Sheet className="production-boq-ledger" aria-labelledby="production-cost-heading">
      <div className="production-boq-tools">
        <h2 id="production-cost-heading">Project total</h2>
        <p className="production-total"><strong>{currency(total)}</strong><span>{count(rows.length, 'line')}</span></p>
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
      </ul> : <Empty title="No BOQ lines yet" description="Add a custom line or copy a specification from Past builds."
        action={<a className="button button-secondary button-md" href={routeHref('production', libraryPage)}>Browse Past builds<RecordChevron/></a>}/>}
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
  const copyItem = view === 'boq' && focus.item && library.find(item => item.id === focus.item);
  const addedLine = view === 'boq' && focus.added && rows.find(row => row.id === focus.added);

  function addItem(item, values, confirm = false) {
    const start = values.start || DEMO_TODAY;
    const entry = { id: uid('boq'), projectId: project.id, catalogueId: item.id, code: item.code || '', title: item.title,
      category: item.category, unit: item.unit, unitCost: Number(item.unitCost), quantity: Number(values.quantity),
      leadDays: Number(item.leadDays), start, end: addDays(start, Number(item.leadDays)), status: 'planned', problem: '',
      dimensions: item.dimensions || '', material: item.material || '', supplier: item.supplier || '', owner: item.owner || '',
      pastProject: item.pastProject || '', finish: item.finish || '', image: item.imageCredit ? '' : item.image || '' };
    // The copy route confirms the save in-page; keep its activity entry without a duplicate toast.
    update(draft => { draft.boq.push(entry); }, { title: 'Added to BOQ', body: entry.title, division: 'production', kind: 'boq', itemId: entry.id, tab: 'boq', recipient: entry.owner,
      ...(confirm && { presentation: 'confirmation' }) });
    go('production', confirm ? { tab: 'boq', added: entry.id } : boqLinePage(entry));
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
    {view === 'workbench' ? <Workbench rows={rows} total={total} specCount={library.length} project={project}/>
      : addedLine ? <BoqAdded row={addedLine} project={project}/>
      : copyItem ? <CopySpec item={copyItem} project={project} onAdd={(item, values) => addItem(item, values, true)}/>
      : view === 'boq' ? <BillOfQuantities key={`${project.id}:${focus.id || ''}`} rows={rows} total={total} library={library} project={project}
        focusId={focus.id} update={update} onAdd={addItem} onSaveSpec={saveToLibrary}/>
        : <PastBuilds library={library} focus={focus} project={project}/>}
  </div>;
}
