import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowDownToLine, ArrowRight, BookmarkPlus, ChevronDown, Plus, Search, X } from 'lucide-react';
import { Badge, Button, Empty, Field, Modal, SectionHead, Tabs, cx } from '../ui.jsx';
import { DEMO_TODAY, PEOPLE, addDays, currency, fmtDate, uid } from '../model.js';
import { CATALOGUE } from './catalogue.js';
import './production.css';

const blankLine = () => ({ title: '', category: 'Custom', unit: 'unit', unitCost: '', quantity: 1, leadDays: 14, start: DEMO_TODAY, dimensions: '', material: '', supplier: '', owner: '', image: '' });
const lineTotal = row => Number(row.unitCost) * Number(row.quantity);
const libraryOrder = item => item.code === '001 CH' ? 0 : item.image ? 1 : 2;
const codeKey = value => String(value || '').toLowerCase().replace(/[\s-]/g, '');
const lineStatuses = { planned: 'Planned', 'in-progress': 'In progress', done: 'Done' };
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

function ProductArt({ item, large = false }) {
  return <span className={cx('prod-art', large && 'prod-art-large')}>
    {item?.image ? <img src={item.image} alt={item.imageAlt || (item.imageCredit ? 'Furniture reference' : `Photo for ${item.title}`)} loading={large ? 'eager' : 'lazy'}/>
      : <span className="art-placeholder">No photo</span>}
  </span>;
}

function LineDetails({ item, onChange }) {
  const set = (key, value) => onChange({ ...item, [key]: value });
  return <div className="form-grid">
    <Field label="Quantity" required><input type="number" min="0.01" step="any" required value={item.quantity} onChange={e => set('quantity', e.target.value)}/></Field>
    <Field label="Unit cost (IDR)" required><input type="number" min="0" required value={item.unitCost} onChange={e => set('unitCost', e.target.value)}/></Field>
    <Field label="Production start" required><input type="date" required value={item.start} onChange={e => set('start', e.target.value)}/></Field>
    <Field label="Lead time (days)" required><input type="number" min="0" max="1000" required value={item.leadDays} onChange={e => set('leadDays', e.target.value)}/></Field>
    <Field label="Dimensions"><input value={item.dimensions || ''} onChange={e => set('dimensions', e.target.value)} placeholder="W × D × H"/></Field>
    <Field label="Materials"><input value={item.material || ''} onChange={e => set('material', e.target.value)}/></Field>
    <Field label="Supplier"><input value={item.supplier || ''} onChange={e => set('supplier', e.target.value)}/></Field>
    <Field label="Owner"><select value={item.owner || ''} onChange={e => set('owner', e.target.value)}><option value="">Unassigned</option>{[...new Set([...PEOPLE, item.owner].filter(Boolean))].map(p => <option key={p}>{p}</option>)}</select></Field>
  </div>;
}

export default function Production({ state, project, update, go, focus, requestLink }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All pieces');
  const [selected, setSelected] = useState(focus.item || null);
  const [editing, setEditing] = useState(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState(blankLine);
  const [photoPending, setPhotoPending] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [issueText, setIssueText] = useState('');
  const [issueFor, setIssueFor] = useState(null);
  const view = focus.tab === 'boq' ? 'boq' : 'library';
  const rows = state.boq.filter(row => row.projectId === project.id);
  const library = [...state.catalogue, ...CATALOGUE];
  const cats = ['All pieces', ...new Set(library.map(x => x.category))];
  const q = query.trim().toLowerCase();
  const codeQuery = codeKey(q);
  const catalogue = library.filter(x => (category === 'All pieces' || x.category === category)
    && (`${x.code || ''} ${x.title} ${x.category} ${x.material} ${x.supplier || ''}`.toLowerCase().includes(q) || (codeQuery && codeKey(x.code).includes(codeQuery))))
    .sort((a, b) => libraryOrder(a) - libraryOrder(b));
  const total = rows.reduce((sum, row) => sum + lineTotal(row), 0);
  const selectedItem = selected && library.find(x => x.id === selected);

  useEffect(() => {
    if (view !== 'boq' || !focus.id) return;
    const frame = requestAnimationFrame(() => [...document.querySelectorAll('.boq-row-focus')].find(el => el.getClientRects().length)?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(frame);
  }, [view, focus.id]);

  function addItem(item, values) {
    const id = uid('boq');
    const start = values.start || DEMO_TODAY;
    const entry = { id, projectId: project.id, catalogueId: item.id, code: item.code || '', title: item.title,
      category: item.category, unit: item.unit, unitCost: Number(item.unitCost), quantity: Number(values.quantity),
      leadDays: Number(item.leadDays), start, end: addDays(start, Number(item.leadDays)), status: 'planned', problem: '',
      dimensions: item.dimensions || '', material: item.material || '', supplier: item.supplier || '', owner: item.owner || '',
      pastProject: item.pastProject || '', finish: item.finish || '', image: item.imageCredit ? '' : item.image || '' };
    update(draft => { draft.boq.push(entry); }, { title: 'Added to BOQ', body: item.title, division: 'production', kind: 'boq', itemId: id, tab: 'boq', recipient: entry.owner });
    setSelected(null);
    setCustomOpen(false);
    go('production', { tab: 'boq', id, kind: 'boq' });
  }

  async function pickPhoto(file) {
    setPhotoError('');
    if (!file) return;
    if (!imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024) { setPhotoError('Choose a JPEG, PNG or WebP under 5 MB.'); return; }
    setPhotoPending(true);
    try {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        setCustom(value => ({ ...value, image: canvas.toDataURL('image/jpeg', .76) }));
      } finally { bitmap.close(); }
    } catch { setPhotoError('This image could not be opened. Try another file.'); }
    finally { setPhotoPending(false); }
  }

  function updateLine(row, changes, title) {
    update(draft => { Object.assign(draft.boq.find(x => x.id === row.id), changes); },
      { title, body: row.title, division: 'production', itemId: row.id, kind: 'boq', tab: 'boq', recipient: changes.owner ?? row.owner });
  }

  function saveToLibrary(row) {
    const existing = library.find(x => x.id === row.catalogueId || x.title.trim().toLowerCase() === row.title.trim().toLowerCase());
    if (existing) { setSelected(existing.id); return; }
    const record = { id: uid('saved'), code: `NEW ${String(state.catalogue.length + 1).padStart(3, '0')}`, title: row.title,
      category: row.category || 'Furniture', unit: row.unit, unitCost: row.unitCost, leadDays: row.leadDays,
      dimensions: row.dimensions, material: row.material, finish: row.finish, supplier: row.supplier, owner: row.owner,
      pastProject: project.name, historyStart: row.start, historyEnd: row.end, description: `Saved from ${project.name}.`, image: row.image || '' };
    update(draft => { draft.catalogue.unshift(record); }, { title: 'Build saved to the catalogue', body: row.title, division: 'production' });
    setSelected(record.id);
  }

  function downloadCsv() {
    const cell = value => { const s = String(value ?? ''); return `"${(/^[\s]*[=+\-@]/.test(s) && typeof value !== 'number' ? "'" + s : s).replaceAll('"', '""')}"`; };
    const header = 'Code,Item,Category,Unit,Quantity,Unit cost (IDR),Lead days,Start,ETA,Dimensions,Materials,Supplier,Owner,Status,Issue';
    const data = rows.map(r => [r.code, r.title, r.category, r.unit, r.quantity, r.unitCost, r.leadDays, r.start, r.end, r.dimensions, r.material, r.supplier, r.owner, r.status, r.problem].map(cell).join(','));
    const url = URL.createObjectURL(new Blob([[header, ...data].join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-production.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const openCustom = () => { setCustom(blankLine()); setPhotoError(''); setCustomOpen(true); };
  const lineArt = row => row.image ? row : library.find(x => x.id === row.catalogueId);
  const openIssue = row => { setIssueFor(row); setIssueText(row.problem || ''); };
  const statusSelect = row => <label className="status-select-wrap">
    <select aria-label={`Status for ${row.title}`} value={row.status} onChange={e => updateLine(row, { status: e.target.value }, 'Production status updated')}>
      {Object.entries(lineStatuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
    </select><Badge tone={row.status === 'planned' ? 'neutral' : 'blue'}>{lineStatuses[row.status]}</Badge><ChevronDown size={12} aria-hidden="true"/>
  </label>;
  const controls = row => <div className="boq-actions">
    <button className={cx('line-control', row.problem && 'line-flagged')} type="button" onClick={() => openIssue(row)} title={row.problem || undefined}>{row.problem ? <><AlertTriangle size={13}/> Flagged</> : 'Flag issue'}</button>
    <button className="line-control" type="button" aria-label={`Edit ${row.title}`} onClick={() => setEditing({ ...row })}>Edit</button>
    <button className="line-control" type="button" aria-label={`Save ${row.title} to catalogue`} title="Save to catalogue or view the existing spec" onClick={() => saveToLibrary(row)}><BookmarkPlus size={14}/></button>
  </div>;

  return <div className="feature-stack production-page">
    <div className="production-nav"><Tabs items={[{ id: 'library', label: 'Past builds' }, { id: 'boq', label: 'Bill of quantities', count: rows.length }]} active={view} onChange={tab => go('production', tab === 'boq' ? { tab } : {})} label="Production sections"/>{requestLink}</div>
    {view === 'library' ? <section className="production-catalogue">
      <SectionHead title="Past builds" subtitle={`${library.length} specifications to reuse`}/>
      <div className="catalogue-controls">
        <label className="production-search"><Search size={17} aria-hidden="true"/><input aria-label="Search catalogue by code, item, material or supplier" placeholder="Search a code, e.g. 001 CH" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={15}/></button>}</label>
        <div className="catalogue-filters" role="group" aria-label="Filter by category">{cats.map(c => <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}</div>
      </div>
      {catalogue.length ? <div className="catalogue-grid">{catalogue.map(item => <article className="catalogue-card" key={item.id}>
        <button type="button" className="catalogue-art-button" onClick={() => setSelected(item.id)} aria-label={`View ${item.title} details`}>
          <ProductArt item={item}/><span className="art-view">View spec <ArrowRight size={13}/></span>{item.image && <span className="reference-label">{item.imageCredit ? 'Reference photo' : 'Local photo'}</span>}
        </button>
        <div className="catalogue-card-copy"><div className="card-meta"><span>{item.code} · {item.category}</span><span>{item.leadDays} day lead</span></div><h3>{item.title}</h3><p>{item.material}</p>
          <div className="catalogue-card-bottom"><strong>{currency(item.unitCost)} <small>/ {item.unit}</small></strong><Button size="icon" icon={Plus} aria-label={`Quick add ${item.code || item.title} to BOQ`} title="Quick add to BOQ" onClick={() => addItem(item, { quantity: 1, start: DEMO_TODAY })}/></div>
        </div>
      </article>)}</div> : <Empty title="No matching builds" description="Try a different code, material or category."/>}
    </section> : <section className="production-boq">
      <SectionHead title="Bill of quantities" subtitle={`${rows.length} ${rows.length === 1 ? 'line' : 'lines'} · ${currency(total)} total`} action={<><Button icon={ArrowDownToLine} onClick={downloadCsv} disabled={!rows.length}>Export BOQ</Button><Button variant="primary" icon={Plus} onClick={openCustom}>Add line</Button></>}/>
      {rows.length ? <>
        <div className="boq-table-wrap"><table className="data-table production-table">
          <thead><tr><th>Specification</th><th>Qty</th><th>Line total</th><th>Start → Finish</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{rows.map(row => <tr className={cx(focus.id === row.id && 'boq-row-focus', row.problem && 'has-issue')} key={row.id}>
            <td><div className="boq-item"><span className="boq-item-art"><ProductArt item={lineArt(row)}/></span><span><b>{row.title}</b><small>{[row.code, row.category, row.owner].filter(Boolean).join(' · ')}</small></span></div></td>
            <td>{row.quantity} {row.unit}</td><td><b>{currency(lineTotal(row))}</b><small className="boq-note">{currency(row.unitCost)} / {row.unit}</small></td>
            <td><span className="boq-dates">{fmtDate(row.start)} <ArrowRight size={12} aria-hidden="true"/> {fmtDate(row.end)}</span><small className="boq-note">{row.leadDays} day lead</small></td><td>{statusSelect(row)}</td><td>{controls(row)}</td>
          </tr>)}</tbody>
        </table></div>
        <div className="boq-mobile-list">{rows.map(row => <article className={cx('boq-mobile-card', focus.id === row.id && 'boq-row-focus')} key={row.id}>
          <div className="mobile-card-top"><h3>{row.title}</h3>{statusSelect(row)}</div>
          <p>{row.quantity} {row.unit} · {currency(lineTotal(row))}{row.owner && ` · ${row.owner}`}</p><p className="boq-dates">{fmtDate(row.start)} <ArrowRight size={12}/> {fmtDate(row.end)} · {row.leadDays} day lead</p>
          {row.problem && <p className="mobile-issue-note">{row.problem}</p>}{controls(row)}
        </article>)}</div>
      </> : <Empty title="No BOQ lines yet" description="Add a custom line or copy a specification from Past builds." action={<Button onClick={() => go('production')}>Browse past builds</Button>}/>}
    </section>}

    {selectedItem && <Modal title={selectedItem.title} description="Past-build specification" onClose={() => setSelected(null)} wide>
      <div className="spec-modal-grid"><div><ProductArt item={selectedItem} large/>{selectedItem.imageCredit && <p className="spec-photo-credit">Reference: {selectedItem.imageCredit}. Not a photograph of this build.</p>}</div>
        <div className="spec-copy"><p>{selectedItem.description}</p><dl>{[
          ['Item code', selectedItem.code], ['Materials', selectedItem.material], ['Supplier', selectedItem.supplier], ['Past project', selectedItem.pastProject],
          ['Build dates', selectedItem.historyStart && `${fmtDate(selectedItem.historyStart)} – ${fmtDate(selectedItem.historyEnd, { year: true })}`], ['Finish', selectedItem.finish],
          ['Dimensions', selectedItem.dimensions], ['Lead time', `${selectedItem.leadDays} days`], ['Unit cost', `${currency(selectedItem.unitCost)} / ${selectedItem.unit}`],
        ].map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text || 'Not specified'}</dd></div>)}</dl>
          <form className="spec-add-form" onSubmit={e => { e.preventDefault(); const fields = new FormData(e.currentTarget); addItem(selectedItem, { quantity: fields.get('quantity'), start: fields.get('start') }); }}>
            <Field label="Quantity"><input name="quantity" type="number" min="0.01" step="any" defaultValue="1" required/></Field><Field label="Production start"><input name="start" type="date" defaultValue={DEMO_TODAY} required/></Field><Button variant="primary" icon={Plus} type="submit">Add spec to BOQ</Button>
          </form>
        </div>
      </div>
    </Modal>}
    {customOpen && <Modal title="Add a custom line" onClose={() => setCustomOpen(false)}>
      <form className="production-modal-form" onSubmit={e => { e.preventDefault(); if (custom.title.trim()) addItem({ ...custom, title: custom.title.trim() }, custom); }}>
        <Field label="Item name" required><input autoFocus required maxLength={105} value={custom.title} onChange={e => setCustom({ ...custom, title: e.target.value })} placeholder="e.g. Entry console"/></Field>
        <div className="form-grid"><Field label="Category"><input required value={custom.category} onChange={e => setCustom({ ...custom, category: e.target.value })}/></Field><Field label="Unit"><input required value={custom.unit} onChange={e => setCustom({ ...custom, unit: e.target.value })}/></Field></div>
        <LineDetails item={custom} onChange={setCustom}/>
        <Field label="Reference photo (optional)" hint="JPEG, PNG or WebP up to 5 MB. A small copy is saved in this browser."><input type="file" accept={imageTypes.join(',')} disabled={photoPending} onChange={e => pickPhoto(e.target.files?.[0])}/></Field>
        {photoError && <p className="text-red small" role="status">{photoError}</p>}
        {custom.image && <div className="custom-photo-preview"><img src={custom.image} alt="Local build photo preview"/><Button size="sm" onClick={() => setCustom({ ...custom, image: '' })}>Remove photo</Button></div>}
        <div className="form-actions"><Button onClick={() => setCustomOpen(false)}>Cancel</Button><Button variant="primary" icon={Plus} type="submit" disabled={photoPending}>Add to BOQ</Button></div>
      </form>
    </Modal>}
    {editing && <Modal title="Edit production line" description={editing.title} onClose={() => setEditing(null)}>
      <form className="production-modal-form" onSubmit={e => { e.preventDefault(); updateLine(editing, { ...editing, quantity: Number(editing.quantity), unitCost: Number(editing.unitCost), leadDays: Number(editing.leadDays), end: addDays(editing.start, editing.leadDays) }, 'Production line updated'); setEditing(null); }}>
        <LineDetails item={editing} onChange={setEditing}/><p className="eta-preview">Estimated finish <strong>{fmtDate(addDays(editing.start, editing.leadDays), { year: true })}</strong></p>
        <div className="form-actions"><Button onClick={() => setEditing(null)}>Cancel</Button><Button variant="primary" type="submit">Save changes</Button></div>
      </form>
    </Modal>}
    {issueFor && <Modal title={issueFor.problem ? 'Update production flag' : 'Flag a production issue'} description={issueFor.title} onClose={() => setIssueFor(null)}>
      <form className="production-modal-form" onSubmit={e => { e.preventDefault(); if (issueText.trim()) { updateLine(issueFor, { problem: issueText.trim() }, 'Production issue flagged'); setIssueFor(null); } }}>
        <Field label="What needs attention?" required><textarea autoFocus rows="4" maxLength={400} value={issueText} onChange={e => setIssueText(e.target.value)} placeholder="e.g. Finish sample awaiting confirmation" required/></Field>
        <div className="form-actions">{issueFor.problem && <Button variant="ghost" onClick={() => { updateLine(issueFor, { problem: '' }, 'Production flag cleared'); setIssueFor(null); }}>Clear flag</Button>}<Button onClick={() => setIssueFor(null)}>Cancel</Button><Button variant="primary" type="submit">Save flag</Button></div>
      </form>
    </Modal>}
  </div>;
}
