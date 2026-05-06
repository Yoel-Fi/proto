import { useState, useRef, useEffect, useCallback } from 'react';

/* ==================== Input ==================== */
export function InputField({ comp, value, error, onChange }) {
  const isRequired = comp.validation?.required;
  const inputId = `field-${comp.id}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = !!error;

  // aria-describedby: always include hint if present; add error id when invalid
  const describedBy = [
    comp.helperText ? hintId : null,
    hasError ? errorId : null,
  ].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label
        htmlFor={inputId}
        className={`field__label${isRequired ? ' field__label--required' : ''}${hasError ? ' field__label--error' : ''}`}
      >
        {comp.label}
      </label>
      <input
        id={inputId}
        className={`field__input${hasError ? ' field__input--error' : ''}`}
        type={comp.inputType || 'text'}
        placeholder={comp.placeholder || ''}
        value={value || ''}
        onChange={(e) => onChange(comp.id, e.target.value)}
        required={isRequired || undefined}
        aria-required={isRequired ? 'true' : undefined}
        aria-invalid={hasError ? 'true' : 'false'}
        aria-describedby={describedBy}
        inputMode={comp.inputmode || undefined}
        autoComplete={comp.autocomplete || undefined}
        dir={comp.dir || undefined}
      />
      {/* Helper text (format hint) — always visible per DESIGN.md */}
      {comp.helperText && (
        <p id={hintId} className="field__helper">{comp.helperText}</p>
      )}
      {/* Error message — separate <p>, only when invalid */}
      {hasError && (
        <p id={errorId} className="field__error" aria-live="polite">{error}</p>
      )}
    </div>
  );
}

/* ==================== Select ==================== */
export function SelectField({ comp, value, error, onChange }) {
  const isRequired = comp.validation?.required;
  const inputId = `field-${comp.id}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = !!error;

  const describedBy = [
    comp.helperText ? hintId : null,
    hasError ? errorId : null,
  ].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label
        htmlFor={inputId}
        className={`field__label${isRequired ? ' field__label--required' : ''}${hasError ? ' field__label--error' : ''}`}
      >
        {comp.label}
      </label>
      <select
        id={inputId}
        className={`field__select${hasError ? ' field__select--error' : ''}${!value ? ' field__select--placeholder' : ''}`}
        value={value || ''}
        onChange={(e) => onChange(comp.id, e.target.value)}
        required={isRequired || undefined}
        aria-required={isRequired ? 'true' : undefined}
        aria-invalid={hasError ? 'true' : 'false'}
        aria-describedby={describedBy}
      >
        <option value="">{comp.placeholder || 'בחר'}</option>
        {(comp.options || []).map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
      {comp.helperText && (
        <p id={hintId} className="field__helper">{comp.helperText}</p>
      )}
      {hasError && (
        <p id={errorId} className="field__error" aria-live="polite">{error}</p>
      )}
    </div>
  );
}

/* ==================== Radio ==================== */
export function RadioGroup({ comp, value, error, onChange }) {
  const isRequired = comp.validation?.required;
  const groupId = `field-${comp.id}`;
  const errorId = `${groupId}-error`;
  const hasError = !!error;

  return (
    <div className="field" role="radiogroup" aria-labelledby={`${groupId}-label`}>
      <label
        id={`${groupId}-label`}
        className={`field__label${isRequired ? ' field__label--required' : ''}${hasError ? ' field__label--error' : ''}`}
      >
        {comp.label}
      </label>
      <div className="radio-group radio-group--horizontal">
        {(comp.options || []).map((opt) => (
          <label key={opt} className="radio-option">
            <input
              type="radio"
              name={comp.id}
              value={opt}
              checked={value === opt}
              onChange={() => onChange(comp.id, opt)}
              required={isRequired || undefined}
              aria-required={isRequired ? 'true' : undefined}
            />
            {opt}
          </label>
        ))}
      </div>
      {hasError && (
        <p id={errorId} className="field__error" aria-live="polite">{error}</p>
      )}
    </div>
  );
}

/* ==================== Checkbox ==================== */
export function CheckboxField({ comp, value, error, onChange }) {
  const inputId = `field-${comp.id}`;
  const errorId = `${inputId}-error`;
  const hasError = !!error;

  return (
    <div className="field">
      <label className="checkbox-option" htmlFor={inputId}>
        <input
          id={inputId}
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(comp.id, e.target.checked)}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={hasError ? errorId : undefined}
        />
        {comp.label}
      </label>
      {hasError && (
        <p id={errorId} className="field__error" aria-live="polite">{error}</p>
      )}
    </div>
  );
}

/* ==================== Date (with calendar popover) ==================== */

const HEB_WEEKDAYS = ['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
const HEB_WEEKDAYS_FULL = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
const HEB_MONTHS = ['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function formatDateDDMMYYYY(d) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()}`;
}

function parseDDMMYYYY(str) {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(str || '');
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  if (d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1) return null;
  return d;
}

/** Apply DD.MM.YYYY mask as user types digits */
function applyDateMask(raw) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    if (i === 2 || i === 4) out += '.';
    out += digits[i];
  }
  return out;
}

function getFullDateLabel(date) {
  const days = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
  const months = ['בינואר','בפברואר','במרץ','באפריל','במאי','ביוני','ביולי','באוגוסט','בספטמבר','באוקטובר','בנובמבר','בדצמבר'];
  return `יום ${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function CalendarPopover({ labelId, selectedDate, minDate, maxDate, onSelect, onClose }) {
  const today = new Date();
  today.setHours(0,0,0,0);
  const initialDate = selectedDate || today;
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const dialogRef = useRef(null);
  const [focusDay, setFocusDay] = useState(selectedDate ? selectedDate.getDate() : today.getDate());

  // Focus trap + close on Escape
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const firstBtn = el.querySelector('button');
    if (firstBtn) firstBtn.focus();

    const handleKey = (e) => {
      if (e.key === 'Escape') { onClose(); return; }
      // Trap focus
      if (e.key === 'Tab') {
        const focusable = el.querySelectorAll('button:not([disabled])');
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose, viewYear, viewMonth]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target)) onClose();
    };
    // Delay to avoid the opening click
    const id = setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => { clearTimeout(id); document.removeEventListener('mousedown', handler); };
  }, [onClose]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  // Sunday=0 based first day of month
  const firstDow = new Date(viewYear, viewMonth, 1).getDay();
  const blanks = Array(firstDow).fill(null);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const isDisabled = (day) => {
    const d = new Date(viewYear, viewMonth, day);
    d.setHours(0,0,0,0);
    if (minDate && d < minDate) return true;
    if (maxDate && d > maxDate) return true;
    return false;
  };

  const isSelected = (day) => {
    if (!selectedDate) return false;
    return selectedDate.getDate() === day && selectedDate.getMonth() === viewMonth && selectedDate.getFullYear() === viewYear;
  };

  const isToday = (day) => {
    return today.getDate() === day && today.getMonth() === viewMonth && today.getFullYear() === viewYear;
  };

  return (
    <div
      ref={dialogRef}
      className="dp-popover"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelId}
    >
      <div className="dp-header">
        <button type="button" className="dp-nav-btn" onClick={prevMonth} aria-label="החודש הקודם">‹</button>
        <span className="dp-month-year" aria-live="polite">{HEB_MONTHS[viewMonth]} {viewYear}</span>
        <button type="button" className="dp-nav-btn" onClick={nextMonth} aria-label="החודש הבא">›</button>
      </div>
      <table className="dp-grid" role="grid">
        <thead>
          <tr>
            {HEB_WEEKDAYS.map((d, i) => (
              <th key={i} className="dp-weekday" aria-label={HEB_WEEKDAYS_FULL[i]}>{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(() => {
            const rows = [];
            const cells = [...blanks, ...days];
            for (let r = 0; r < Math.ceil(cells.length / 7); r++) {
              rows.push(
                <tr key={r}>
                  {Array.from({ length: 7 }, (_, c) => {
                    const idx = r * 7 + c;
                    const day = cells[idx];
                    if (!day) return <td key={c} className="dp-cell dp-cell--empty" />;
                    const disabled = isDisabled(day);
                    const selected = isSelected(day);
                    const todayCell = isToday(day);
                    const cellDate = new Date(viewYear, viewMonth, day);
                    return (
                      <td key={c} className="dp-cell">
                        <button
                          type="button"
                          className={`dp-day${selected ? ' dp-day--selected' : ''}${todayCell ? ' dp-day--today' : ''}`}
                          disabled={disabled}
                          aria-disabled={disabled ? 'true' : undefined}
                          aria-selected={selected ? 'true' : undefined}
                          aria-current={todayCell ? 'date' : undefined}
                          aria-label={getFullDateLabel(cellDate)}
                          onClick={() => { if (!disabled) onSelect(cellDate); }}
                        >
                          {day}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            }
            return rows;
          })()}
        </tbody>
      </table>
    </div>
  );
}

export function DateField({ comp, value, error, onChange }) {
  const isRequired = comp.validation?.required;
  const inputId = `field-${comp.id}`;
  const labelId = `${inputId}-label`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const hasError = !!error;
  const helperText = comp.helperText || 'יש להזין בפורמט DD.MM.YYYY';
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const wrapperRef = useRef(null);

  const describedBy = [
    hintId,
    hasError ? errorId : null,
  ].filter(Boolean).join(' ') || undefined;

  const selectedDate = parseDDMMYYYY(value);

  const handleInputChange = (e) => {
    const masked = applyDateMask(e.target.value);
    onChange(comp.id, masked);
  };

  const handleSelect = useCallback((date) => {
    onChange(comp.id, formatDateDDMMYYYY(date));
    setOpen(false);
    // Return focus to trigger per DESIGN.md
    setTimeout(() => triggerRef.current?.focus(), 0);
  }, [comp.id, onChange]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setTimeout(() => triggerRef.current?.focus(), 0);
  }, []);

  return (
    <div className="field field--date" ref={wrapperRef}>
      <label
        id={labelId}
        htmlFor={inputId}
        className={`field__label${isRequired ? ' field__label--required' : ''}${hasError ? ' field__label--error' : ''}`}
      >
        {comp.label}
      </label>
      <div className="dp-input-row">
        <input
          id={inputId}
          className={`field__date${hasError ? ' field__date--error' : ''}`}
          type="text"
          inputMode="numeric"
          placeholder="DD.MM.YYYY"
          autoComplete={comp.autocomplete || 'bday'}
          dir="ltr"
          value={value || ''}
          onChange={handleInputChange}
          required={isRequired || undefined}
          aria-required={isRequired ? 'true' : undefined}
          aria-invalid={hasError ? 'true' : 'false'}
          aria-describedby={describedBy}
        />
        <button
          ref={triggerRef}
          type="button"
          className="dp-trigger"
          aria-label="פתח לוח שנה"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
            <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
            <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
      {open && (
        <CalendarPopover
          labelId={labelId}
          selectedDate={selectedDate}
          minDate={comp.minDate ? new Date(comp.minDate) : undefined}
          maxDate={comp.maxDate ? new Date(comp.maxDate) : undefined}
          onSelect={handleSelect}
          onClose={handleClose}
        />
      )}
      {/* Format hint — always visible per DESIGN.md */}
      <p id={hintId} className="field__helper">{helperText}</p>
      {hasError && (
        <p id={errorId} className="field__error" aria-live="polite">{error}</p>
      )}
    </div>
  );
}

/* ==================== Text ==================== */
const STYLE_MAP = {
  // Legacy aliases
  h5: 'typo-h5',
  subtitle1: 'typo-subtitle1',
  subtitle2: 'typo-subtitle2',
  body1: 'typo-body1',
  body2: 'typo-body2',
  caption: 'typo-caption',
  // Design system tokens
  'heading-hero': 'typo-heading-hero',
  'heading-page': 'typo-heading-page',
  'heading-section': 'typo-heading-section',
  'heading-card': 'typo-heading-card',
  'body-lg': 'typo-body-lg',
  'body-md': 'typo-body-md',
  'body-sm': 'typo-body-sm',
  footnote: 'typo-footnote',
};

/* Map styles to semantic heading elements */
const HEADING_TAGS = {
  'heading-hero': 'h1',
  'heading-page': 'h2',
  'heading-section': 'h3',
  'heading-card': 'h4',
  h5: 'h3',
  subtitle1: 'h4',
};

export function TextBlock({ comp }) {
  const cls = STYLE_MAP[comp.style] || 'typo-body1';
  const Tag = HEADING_TAGS[comp.style] || 'p';
  return <Tag className={cls}>{comp.content}</Tag>;
}

/* ==================== Divider ==================== */
export function Divider() {
  return <div className="divider" />;
}

/* ==================== Alert ==================== */
export function Alert({ comp }) {
  const variant = comp.variant || 'info';
  const icon = variant === 'error' ? '⚠' : 'ℹ';
  return (
    <div className={`alert alert--${variant}`} role="alert">
      <span className="alert__icon" aria-hidden="true">{icon}</span>
      <span>{comp.message}</span>
    </div>
  );
}

/* ==================== Button ==================== */
export function Button({ comp, onAction }) {
  const variant = comp.variant || 'primary';
  const isDisabled = variant === 'disabled';
  return (
    <button
      className={`btn btn--primary${isDisabled ? ' btn--disabled' : ''}`}
      disabled={isDisabled}
      onClick={() => !isDisabled && onAction && onAction(comp.action || 'none')}
    >
      {comp.label}
    </button>
  );
}

/* ==================== Segmented ==================== */
export function Segmented({ comp, value, error, onChange }) {
  const isRequired = comp.validation?.required;
  return (
    <div className="field">
      {comp.label && (
        <label className={`field__label${isRequired ? ' field__label--required' : ''}`}>
          {comp.label}
        </label>
      )}
      <div className="segmented" role="radiogroup">
        {(comp.options || []).map((opt) => (
          <button
            key={opt}
            className={`segmented__option${value === opt ? ' segmented__option--active' : ''}`}
            onClick={() => onChange(comp.id, opt)}
            type="button"
            role="radio"
            aria-checked={value === opt}
          >
            {opt}
          </button>
        ))}
      </div>
      {error && <p className="field__error" aria-live="polite">{error}</p>}
    </div>
  );
}

/* ==================== Tabs ==================== */
export function TabBar({ comp, value, onChange }) {
  const activeIdx = typeof value === 'number' ? value : 0;
  return (
    <div className="tab-bar" role="tablist">
      {(comp.tabs || []).map((tab, idx) => (
        <button
          key={idx}
          className={`tab-bar__tab${idx === activeIdx ? ' tab-bar__tab--active' : ''}`}
          onClick={() => onChange(comp.id, idx)}
          type="button"
          role="tab"
          aria-selected={idx === activeIdx}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

/* ==================== Group ==================== */
export function Group({ comp, values, errors, onChange, onAction }) {
  const cols = comp.columns || 1;
  return (
    <div className="group">
      {comp.label && <div className="group__label typo-subtitle2">{comp.label}</div>}
      <div className={`group__grid group__grid--${cols}`}>
        {(comp.components || []).map((child, idx) => (
          <ProtoComponent
            key={child.id || idx}
            comp={child}
            values={values}
            errors={errors}
            onChange={onChange}
            onAction={onAction}
          />
        ))}
      </div>
    </div>
  );
}

/* ==================== Dynamic Renderer ==================== */
export function ProtoComponent({ comp, values, errors, onChange, onAction }) {
  const value = comp.id ? values[comp.id] : undefined;
  const error = comp.id ? errors[comp.id] : undefined;

  switch (comp.type) {
    case 'input':
      return <InputField comp={comp} value={value} error={error} onChange={onChange} />;
    case 'select':
      return <SelectField comp={comp} value={value} error={error} onChange={onChange} />;
    case 'radio':
      return <RadioGroup comp={comp} value={value} error={error} onChange={onChange} />;
    case 'checkbox':
      return <CheckboxField comp={comp} value={value} error={error} onChange={onChange} />;
    case 'date':
      return <DateField comp={comp} value={value} error={error} onChange={onChange} />;
    case 'text':
      return <TextBlock comp={comp} />;
    case 'divider':
      return <Divider />;
    case 'alert':
      return <Alert comp={comp} />;
    case 'button':
      return <Button comp={comp} onAction={onAction} />;
    case 'segmented':
      return <Segmented comp={comp} value={value} error={error} onChange={onChange} />;
    case 'tabs':
      return <TabBar comp={comp} value={value} onChange={onChange} />;
    case 'group':
      return <Group comp={comp} values={values} errors={errors} onChange={onChange} onAction={onAction} />;
    default:
      return null;
  }
}
