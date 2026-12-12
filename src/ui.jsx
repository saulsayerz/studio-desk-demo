import { useEffect, useId, useRef } from 'react';
import { ChevronDown, Inbox, X } from 'lucide-react';

export const cx = (...classes) => classes.filter(Boolean).join(' ');

export function Button({ children, icon: Icon, variant = 'secondary', size = 'md', className, type = 'button', ...props }) {
  return <button type={type} className={cx('button', `button-${variant}`, `button-${size}`, className)} {...props}>
    {Icon && <Icon size={16} aria-hidden="true" />}{children}
  </button>;
}

export function Badge({ tone = 'neutral', children, className, ...props }) {
  return <span className={cx('badge', `badge-${tone}`, className)} {...props}>{children}</span>;
}

export function Panel({ children, className, ...props }) {
  return <section className={cx('panel', className)} {...props}>{children}</section>;
}

export function SectionHead({ title, subtitle, action, eyebrow, className }) {
  return <header className={cx('section-head', className)}>
    <div className="section-title">{eyebrow && <p className="overline">{eyebrow}</p>}<h2>{title}</h2>{subtitle && <p className="muted">{subtitle}</p>}</div>
    {action && <div className="section-action">{action}</div>}
  </header>;
}

export function FolioHead({ title, subtitle, action }) {
  return <header className="folio-head">
    <div><h1 id="page-title">{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    {action && <div className="folio-actions">{action}</div>}
  </header>;
}

export function Sheet({ as: Tag = 'section', title, meta, action, className, children, ...props }) {
  const id = useId();
  return <Tag className={cx('work-sheet', className)} aria-labelledby={title ? id : undefined} {...props}>
    {title && <header className="sheet-heading"><h2 id={id}>{title}</h2>{meta && <span className="sheet-meta">{meta}</span>}{action}</header>}
    {children}
  </Tag>;
}

export function Empty({ title, description, icon: Icon = Inbox, action }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={21} aria-hidden="true" /></span><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>;
}

export function Modal({ title, description, onClose, wide, children, className }) {
  const ref = useRef();
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => { if (d?.open) d.close(); };
  }, []);
  return <dialog className={cx('modal', wide && 'modal-wide', className)} ref={ref} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => {
    if (e.target !== ref.current) return;
    const box = ref.current.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) onClose();
  }}>
    <div className="modal-shell">
      <header className="modal-head"><div><h2 id={titleId}>{title}</h2>{description && <p className="muted">{description}</p>}</div><Button variant="ghost" size="icon" icon={X} aria-label="Close dialog" onClick={onClose} /></header>
      {children}
    </div>
  </dialog>;
}

export function Field({ label, hint, required, children, className }) {
  return <label className={cx('field', className)}><span className="field-label">{label}{required && <span aria-hidden="true" className="field-required"> *</span>}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

export function OptionalFields({ label, children, className }) {
  return <details className={cx('field-disclosure', className)} onInvalid={e => { e.currentTarget.open = true; }}>
    <summary><span>{label}</span><ChevronDown size={16} aria-hidden="true"/></summary>
    <div className="field-disclosure-body">{children}</div>
  </details>;
}

export function Tabs({ items, active, onChange, label = 'Section', className }) {
  return <div className={cx('tabs', className)} role="group" aria-label={label}>
    {items.map(i => <button type="button" key={i.id} aria-pressed={active === i.id} data-active={active === i.id} onClick={() => onChange(i.id)}>{i.label}{i.count != null && <span className="tab-count">{i.count}</span>}</button>)}
  </div>;
}

export function Avatar({ name, size = 'md', className }) {
  const initials = String(name || '?').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join('');
  return <span title={name} aria-label={name} className={cx('avatar', `avatar-${size}`, `avatar-color-${(initials.charCodeAt(0) || 0) % 4}`, className)}>{initials}</span>;
}

export function TableWrap({ children, className, ...props }) {
  return <div className={cx('table-wrap', className)} {...props}>{children}</div>;
}
