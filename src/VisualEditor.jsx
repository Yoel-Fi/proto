import { useState, useCallback, createContext, useContext, useRef } from 'react';

/* ==================== Drag Context ==================== */
const DragCtx = createContext(null);

/*
  Path-based addressing for nested component lists:
    - Root list:              path = []
    - Group at root index 2:  path = [2]
    - Nested group inside:    path = [2, 0]

  The DragContext carries:
    - dragSource: { path, index }  (where the item is coming from)
    - dragComp: the component object being dragged
    - moveComponent(fromPath, fromIndex, toPath, toIndex)
*/

/* ==================== Constants ==================== */
const COMPONENT_TYPES = [
  { type: 'input', label: 'Input', icon: 'Aa' },
  { type: 'select', label: 'Select', icon: '▾' },
  { type: 'radio', label: 'Radio', icon: '◉' },
  { type: 'checkbox', label: 'Checkbox', icon: '☑' },
  { type: 'date', label: 'Date', icon: '📅' },
  { type: 'segmented', label: 'Segmented', icon: '▣' },
  { type: 'tabs', label: 'Tabs', icon: '⊞' },
  { type: 'text', label: 'Text', icon: 'T' },
  { type: 'divider', label: 'Divider', icon: '—' },
  { type: 'alert', label: 'Alert', icon: '!' },
  { type: 'button', label: 'Button', icon: '▶' },
  { type: 'group', label: 'Group', icon: '⊡' },
];

const INPUT_TYPES = ['text', 'number', 'email', 'tel', 'password', 'url'];
const LAYOUT_OPTIONS = ['card', 'full', 'sidebar'];
const STYLE_OPTIONS = [
  'h5', 'subtitle1', 'subtitle2', 'body1', 'body2', 'caption',
  'heading-hero', 'heading-page', 'heading-section', 'heading-card',
  'body-lg', 'body-md', 'body-sm', 'footnote',
];
const ALERT_VARIANTS = ['info', 'error'];
const BUTTON_VARIANTS = ['primary', 'secondary', 'disabled'];
const VALIDATION_TYPES = ['numeric', 'alpha', 'email', 'israeliId'];
const STEP_STATUSES = ['completed', 'active', 'upcoming'];

let _idCounter = 0;
function genId(type) {
  return `${type}_${++_idCounter}`;
}

function makeDefault(type) {
  switch (type) {
    case 'input': return { type, id: genId('input'), label: 'Label' };
    case 'select': return { type, id: genId('select'), label: 'Label', options: ['Option 1', 'Option 2'] };
    case 'radio': return { type, id: genId('radio'), label: 'Label', options: ['Option 1', 'Option 2'] };
    case 'checkbox': return { type, id: genId('checkbox'), label: 'Label' };
    case 'date': return { type, id: genId('date'), label: 'Label' };
    case 'segmented': return { type, id: genId('seg'), label: 'Label', options: ['A', 'B'] };
    case 'tabs': return { type, id: genId('tabs'), tabs: ['Tab 1', 'Tab 2'] };
    case 'text': return { type, content: 'Text content', style: 'body1' };
    case 'divider': return { type: 'divider' };
    case 'alert': return { type, message: 'Alert message', variant: 'info' };
    case 'button': return { type, label: 'Button', variant: 'primary' };
    case 'group': return { type, label: 'Group', columns: 2, components: [] };
    default: return { type };
  }
}

function getCompSummary(comp) {
  if (comp.label) return comp.label;
  if (comp.content) return comp.content.substring(0, 40);
  if (comp.message) return comp.message.substring(0, 40);
  if (comp.type === 'divider') return '---';
  return comp.type;
}

/* ==================== Path helpers ==================== */
function pathsEqual(a, b) {
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

/** Is `child` a descendant path of `ancestor`? e.g. [2,0] is under [2] */
function isDescendant(child, ancestor) {
  if (child.length <= ancestor.length) return false;
  return ancestor.every((v, i) => child[i] === v);
}

/** Get the components array at a given path inside a top-level components array */
function getListAtPath(components, path) {
  let list = components;
  for (const idx of path) {
    list = list[idx].components;
  }
  return list;
}

/** Deep clone components and perform a move operation */
function performMove(components, fromPath, fromIndex, toPath, toIndex) {
  const clone = JSON.parse(JSON.stringify(components));

  // Get source list and extract the item
  const srcList = getListAtPath(clone, fromPath);
  const [item] = srcList.splice(fromIndex, 1);

  // Adjust toIndex if same list and source was before target
  let adjustedToIndex = toIndex;
  if (pathsEqual(fromPath, toPath) && fromIndex < toIndex) {
    adjustedToIndex--;
  }

  // Get target list and insert
  const dstList = getListAtPath(clone, toPath);
  dstList.splice(adjustedToIndex, 0, item);

  return clone;
}

/* ==================== Drop Zone ==================== */
function DropZone({ path, index }) {
  const { dragSource, onDrop } = useContext(DragCtx);
  const [active, setActive] = useState(false);

  if (!dragSource) return <div className="ve-dropzone ve-dropzone--idle" />;

  // Prevent dropping onto own position or adjacent (no-op)
  const isSameList = pathsEqual(dragSource.path, path);
  const isNoOp = isSameList && (dragSource.index === index || dragSource.index === index - 1);

  // Prevent dropping a group into itself or its descendants
  const srcFullPath = [...dragSource.path, dragSource.index];
  const isIntoSelf = isDescendant(path, srcFullPath) || pathsEqual(path, srcFullPath);

  if (isNoOp || isIntoSelf) return <div className="ve-dropzone ve-dropzone--idle" />;

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setActive(true);
  };

  const handleDragLeave = () => setActive(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setActive(false);
    onDrop(path, index);
  };

  return (
    <div
      className={`ve-dropzone ${active ? 've-dropzone--active' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    />
  );
}

/* ==================== Group Drop Target (drop INTO a group) ==================== */
function GroupDropTarget({ path, groupIndex, childCount }) {
  const { dragSource, onDrop } = useContext(DragCtx);
  const [active, setActive] = useState(false);

  if (!dragSource) return null;

  // The target path for dropping INTO this group
  const targetPath = [...path, groupIndex];
  const targetIndex = childCount; // append at end

  // Prevent dropping a group into itself
  const srcFullPath = [...dragSource.path, dragSource.index];
  const isIntoSelf = isDescendant(targetPath, srcFullPath) || pathsEqual(targetPath, srcFullPath);
  if (isIntoSelf) return null;

  // Don't show if already in this group's list
  const isSameList = pathsEqual(dragSource.path, targetPath);
  if (isSameList) return null;

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setActive(true);
  };

  const handleDragLeave = () => setActive(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setActive(false);
    onDrop(targetPath, targetIndex);
  };

  return (
    <div
      className={`ve-group-drop ${active ? 've-group-drop--active' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      Drop into group
    </div>
  );
}

/* ==================== Tag List Editor ==================== */
function TagListEditor({ items, onChange, placeholder }) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const val = draft.trim();
    if (!val) return;
    onChange([...items, val]);
    setDraft('');
  };

  const handleRemove = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="ve-tags">
      <div className="ve-tags__list">
        {items.map((item, idx) => (
          <span key={idx} className="ve-tag">
            {item}
            <button type="button" className="ve-tag__remove" onClick={() => handleRemove(idx)}>&times;</button>
          </span>
        ))}
      </div>
      <div className="ve-tags__input-row">
        <input
          className="ve-input ve-input--sm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Add item...'}
        />
        <button type="button" className="ve-btn ve-btn--xs" onClick={handleAdd}>+</button>
      </div>
    </div>
  );
}

/* ==================== Steps Editor (sidebar) ==================== */
function StepsEditor({ steps, onChange }) {
  const addStep = () => onChange([...steps, { label: 'Step', status: 'upcoming' }]);
  const removeStep = (idx) => onChange(steps.filter((_, i) => i !== idx));
  const updateStep = (idx, key, val) => {
    const next = steps.map((s, i) => i === idx ? { ...s, [key]: val } : s);
    onChange(next);
  };

  return (
    <div className="ve-steps">
      {steps.map((step, idx) => (
        <div key={idx} className="ve-steps__row">
          <input
            className="ve-input ve-input--sm"
            value={step.label}
            onChange={(e) => updateStep(idx, 'label', e.target.value)}
            placeholder="Step label"
          />
          <select
            className="ve-select ve-select--sm"
            value={step.status || 'upcoming'}
            onChange={(e) => updateStep(idx, 'status', e.target.value)}
          >
            {STEP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="button" className="ve-btn ve-btn--xs ve-btn--danger" onClick={() => removeStep(idx)}>&times;</button>
        </div>
      ))}
      <button type="button" className="ve-btn ve-btn--xs" onClick={addStep}>+ Add Step</button>
    </div>
  );
}

/* ==================== Validation Editor ==================== */
function ValidationEditor({ validation, onChange }) {
  const v = validation || {};
  const update = (key, val) => {
    const next = { ...v, [key]: val };
    if (val === '' || val === false || val === undefined) delete next[key];
    onChange(Object.keys(next).length > 0 ? next : undefined);
  };

  return (
    <div className="ve-validation">
      <label className="ve-check-row">
        <input type="checkbox" checked={!!v.required} onChange={(e) => update('required', e.target.checked || undefined)} />
        Required
      </label>
      <div className="ve-field-row">
        <label className="ve-label">Type</label>
        <select className="ve-select" value={v.type || ''} onChange={(e) => update('type', e.target.value || undefined)}>
          <option value="">None</option>
          {VALIDATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="ve-field-row ve-field-row--half">
        <div>
          <label className="ve-label">Min</label>
          <input className="ve-input ve-input--sm" type="number" value={v.min ?? ''} onChange={(e) => update('min', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
        <div>
          <label className="ve-label">Max</label>
          <input className="ve-input ve-input--sm" type="number" value={v.max ?? ''} onChange={(e) => update('max', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
      </div>
      <div className="ve-field-row ve-field-row--half">
        <div>
          <label className="ve-label">Min Length</label>
          <input className="ve-input ve-input--sm" type="number" value={v.minLength ?? ''} onChange={(e) => update('minLength', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
        <div>
          <label className="ve-label">Max Length</label>
          <input className="ve-input ve-input--sm" type="number" value={v.maxLength ?? ''} onChange={(e) => update('maxLength', e.target.value ? Number(e.target.value) : undefined)} />
        </div>
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Pattern (regex)</label>
        <input className="ve-input" value={v.pattern || ''} onChange={(e) => update('pattern', e.target.value || undefined)} placeholder="e.g. ^[0-9]+$" />
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Error message</label>
        <input className="ve-input" value={v.message || ''} onChange={(e) => update('message', e.target.value || undefined)} placeholder="Custom error text" />
      </div>
    </div>
  );
}

/* ==================== Component Editor ==================== */
function ComponentFields({ comp, onChange }) {
  const update = (key, val) => {
    const next = { ...comp, [key]: val };
    if (val === '' || val === undefined) delete next[key];
    onChange(next);
  };

  const hasId = ['input', 'select', 'radio', 'checkbox', 'date', 'segmented', 'tabs'].includes(comp.type);
  const hasValidation = ['input', 'select', 'radio', 'checkbox', 'date', 'segmented'].includes(comp.type);

  return (
    <div className="ve-comp-fields">
      {hasId && (
        <div className="ve-field-row">
          <label className="ve-label">ID</label>
          <input className="ve-input" value={comp.id || ''} onChange={(e) => update('id', e.target.value)} placeholder="Unique ID" />
        </div>
      )}

      {(comp.type === 'input' || comp.type === 'select' || comp.type === 'radio' ||
        comp.type === 'checkbox' || comp.type === 'date' || comp.type === 'segmented') && (
        <div className="ve-field-row">
          <label className="ve-label">Label</label>
          <input className="ve-input" value={comp.label || ''} onChange={(e) => update('label', e.target.value)} />
        </div>
      )}

      {comp.type === 'input' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Placeholder</label>
            <input className="ve-input" value={comp.placeholder || ''} onChange={(e) => update('placeholder', e.target.value)} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Helper text</label>
            <input className="ve-input" value={comp.helperText || ''} onChange={(e) => update('helperText', e.target.value)} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Input type</label>
            <select className="ve-select" value={comp.inputType || 'text'} onChange={(e) => update('inputType', e.target.value)}>
              {INPUT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Default value</label>
            <input className="ve-input" value={comp.value || ''} onChange={(e) => update('value', e.target.value)} />
          </div>
        </>
      )}

      {comp.type === 'select' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Placeholder</label>
            <input className="ve-input" value={comp.placeholder || ''} onChange={(e) => update('placeholder', e.target.value)} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Options</label>
            <TagListEditor items={comp.options || []} onChange={(opts) => update('options', opts)} placeholder="Add option..." />
          </div>
        </>
      )}

      {comp.type === 'radio' && (
        <div className="ve-field-row">
          <label className="ve-label">Options</label>
          <TagListEditor items={comp.options || []} onChange={(opts) => update('options', opts)} placeholder="Add option..." />
        </div>
      )}

      {comp.type === 'segmented' && (
        <div className="ve-field-row">
          <label className="ve-label">Options</label>
          <TagListEditor items={comp.options || []} onChange={(opts) => update('options', opts)} placeholder="Add option..." />
        </div>
      )}

      {comp.type === 'tabs' && (
        <div className="ve-field-row">
          <label className="ve-label">Tabs</label>
          <TagListEditor items={comp.tabs || []} onChange={(tabs) => update('tabs', tabs)} placeholder="Add tab..." />
        </div>
      )}

      {comp.type === 'text' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Content</label>
            <textarea className="ve-textarea" value={comp.content || ''} onChange={(e) => update('content', e.target.value)} rows={3} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Style</label>
            <select className="ve-select" value={comp.style || 'body1'} onChange={(e) => update('style', e.target.value)}>
              {STYLE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </>
      )}

      {comp.type === 'alert' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Message</label>
            <textarea className="ve-textarea" value={comp.message || ''} onChange={(e) => update('message', e.target.value)} rows={2} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Variant</label>
            <select className="ve-select" value={comp.variant || 'info'} onChange={(e) => update('variant', e.target.value)}>
              {ALERT_VARIANTS.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </>
      )}

      {comp.type === 'button' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Label</label>
            <input className="ve-input" value={comp.label || ''} onChange={(e) => update('label', e.target.value)} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Variant</label>
            <select className="ve-select" value={comp.variant || 'primary'} onChange={(e) => update('variant', e.target.value)}>
              {BUTTON_VARIANTS.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Action</label>
            <input className="ve-input" value={comp.action || ''} onChange={(e) => update('action', e.target.value)} placeholder="e.g. validate, none" />
          </div>
        </>
      )}

      {comp.type === 'group' && (
        <>
          <div className="ve-field-row">
            <label className="ve-label">Label</label>
            <input className="ve-input" value={comp.label || ''} onChange={(e) => update('label', e.target.value)} />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Columns</label>
            <select className="ve-select" value={comp.columns || 1} onChange={(e) => update('columns', Number(e.target.value))}>
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
          </div>
        </>
      )}

      {hasValidation && (
        <details className="ve-details">
          <summary className="ve-details__summary">Validation</summary>
          <ValidationEditor
            validation={comp.validation}
            onChange={(v) => update('validation', v)}
          />
        </details>
      )}
    </div>
  );
}

/* ==================== Component Card ==================== */
function ComponentCard({ comp, index, total, path, onUpdate, onRemove, onDuplicate, onMove }) {
  const [expanded, setExpanded] = useState(false);
  const { startDrag, dragSource } = useContext(DragCtx);
  const typeInfo = COMPONENT_TYPES.find((t) => t.type === comp.type) || { icon: '?', label: comp.type };

  const isDragging = dragSource && pathsEqual(dragSource.path, path) && dragSource.index === index;

  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    // Set minimal drag data (required by Firefox)
    e.dataTransfer.setData('text/plain', '');
    startDrag(path, index, comp);
  };

  const handleDragEnd = () => {
    startDrag(null, null, null); // clear
  };

  const handleHeaderClick = (e) => {
    // Only toggle expand if this was a real click, not the end of a drag
    if (!e.defaultPrevented) {
      setExpanded(!expanded);
    }
  };

  return (
    <div className={`ve-card ${expanded ? 've-card--expanded' : ''} ${isDragging ? 've-card--dragging' : ''}`}>
      <div
        className="ve-card__header"
        draggable="true"
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleHeaderClick}
      >
        <div className="ve-card__drag-handle" title="Drag to reorder">⠿</div>
        <span className="ve-card__icon">{typeInfo.icon}</span>
        <span className="ve-card__type">{typeInfo.label}</span>
        <span className="ve-card__summary">{getCompSummary(comp)}</span>
        <span className="ve-card__chevron">{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Group drop target — shown on the collapsed card header when dragging */}
      {comp.type === 'group' && !expanded && (
        <GroupDropTarget path={path} groupIndex={index} childCount={(comp.components || []).length} />
      )}

      {expanded && (
        <div className="ve-card__body">
          <ComponentFields comp={comp} onChange={onUpdate} />

          {comp.type === 'group' && (
            <div className="ve-nested">
              <label className="ve-label">Components</label>
              <ComponentList
                components={comp.components || []}
                path={[...path, index]}
                onChange={(children) => onUpdate({ ...comp, components: children })}
              />
            </div>
          )}

          <div className="ve-card__actions">
            <button type="button" className="ve-btn ve-btn--xs" disabled={index === 0} onClick={() => onMove(-1)} title="Move up">↑</button>
            <button type="button" className="ve-btn ve-btn--xs" disabled={index === total - 1} onClick={() => onMove(1)} title="Move down">↓</button>
            <button type="button" className="ve-btn ve-btn--xs" onClick={onDuplicate} title="Duplicate">⧉</button>
            <button type="button" className="ve-btn ve-btn--xs ve-btn--danger" onClick={onRemove} title="Delete">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== Component List ==================== */
function ComponentList({ components, path, onChange }) {
  const [showPicker, setShowPicker] = useState(false);

  const handleUpdate = (idx, newComp) => {
    const next = components.map((c, i) => i === idx ? newComp : c);
    onChange(next);
  };

  const handleRemove = (idx) => {
    onChange(components.filter((_, i) => i !== idx));
  };

  const handleDuplicate = (idx) => {
    const dup = JSON.parse(JSON.stringify(components[idx]));
    if (dup.id) dup.id = genId(dup.type);
    onChange([...components.slice(0, idx + 1), dup, ...components.slice(idx + 1)]);
  };

  const handleMove = (idx, dir) => {
    const next = [...components];
    const target = idx + dir;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const handleAdd = (type) => {
    onChange([...components, makeDefault(type)]);
    setShowPicker(false);
  };

  return (
    <div className="ve-comp-list">
      {/* Drop zone before first item */}
      <DropZone path={path} index={0} />

      {components.map((comp, idx) => (
        <div key={comp.id || `comp-${idx}`}>
          <ComponentCard
            comp={comp}
            index={idx}
            total={components.length}
            path={path}
            onUpdate={(c) => handleUpdate(idx, c)}
            onRemove={() => handleRemove(idx)}
            onDuplicate={() => handleDuplicate(idx)}
            onMove={(dir) => handleMove(idx, dir)}
          />
          {/* Drop zone after each item */}
          <DropZone path={path} index={idx + 1} />
        </div>
      ))}

      <div className="ve-add-area">
        {showPicker ? (
          <div className="ve-picker">
            <div className="ve-picker__grid">
              {COMPONENT_TYPES.map((ct) => (
                <button
                  key={ct.type}
                  type="button"
                  className="ve-picker__item"
                  onClick={() => handleAdd(ct.type)}
                >
                  <span className="ve-picker__icon">{ct.icon}</span>
                  <span className="ve-picker__label">{ct.label}</span>
                </button>
              ))}
            </div>
            <button type="button" className="ve-btn ve-btn--xs ve-btn--muted" onClick={() => setShowPicker(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="ve-btn ve-btn--add" onClick={() => setShowPicker(true)}>
            + Add Component
          </button>
        )}
      </div>
    </div>
  );
}

/* ==================== Page Settings ==================== */
function PageSettings({ pageDef, onChange }) {
  const update = (key, val) => {
    const next = { ...pageDef, [key]: val };
    if (val === '' || val === undefined) delete next[key];
    onChange(next);
  };

  const layout = pageDef.layout || 'card';

  return (
    <div className="ve-section">
      <div className="ve-section__title">Page Settings</div>
      <div className="ve-field-row">
        <label className="ve-label">Title</label>
        <input className="ve-input" value={pageDef.title || ''} onChange={(e) => update('title', e.target.value)} />
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Subtitle</label>
        <input className="ve-input" value={pageDef.subtitle || ''} onChange={(e) => update('subtitle', e.target.value)} />
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Layout</label>
        <select className="ve-select" value={layout} onChange={(e) => update('layout', e.target.value)}>
          {LAYOUT_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Submit label</label>
        <input className="ve-input" value={pageDef.submitLabel ?? ''} onChange={(e) => update('submitLabel', e.target.value)} placeholder="שליחה" />
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Submit action</label>
        <select className="ve-select" value={pageDef.submitAction || 'validate'} onChange={(e) => update('submitAction', e.target.value)}>
          <option value="validate">validate</option>
          <option value="none">none</option>
        </select>
      </div>
      <div className="ve-field-row">
        <label className="ve-label">Direction</label>
        <select className="ve-select" value={pageDef.dir || 'rtl'} onChange={(e) => update('dir', e.target.value)}>
          <option value="rtl">RTL</option>
          <option value="ltr">LTR</option>
        </select>
      </div>

      {layout === 'sidebar' && (
        <details className="ve-details" open>
          <summary className="ve-details__summary">Sidebar</summary>
          <div className="ve-field-row">
            <label className="ve-label">Sidebar title</label>
            <input
              className="ve-input"
              value={pageDef.sidebar?.title || ''}
              onChange={(e) => update('sidebar', { ...pageDef.sidebar, title: e.target.value, steps: pageDef.sidebar?.steps || [] })}
            />
          </div>
          <div className="ve-field-row">
            <label className="ve-label">Steps</label>
            <StepsEditor
              steps={pageDef.sidebar?.steps || []}
              onChange={(steps) => update('sidebar', { ...pageDef.sidebar, title: pageDef.sidebar?.title || '', steps })}
            />
          </div>
        </details>
      )}
    </div>
  );
}

/* ==================== Main Visual Editor ==================== */
export default function VisualEditor({ pageDef, onChange }) {
  const [dragSource, setDragSource] = useState(null);
  const dragSourceRef = useRef(null);
  const componentsRef = useRef(pageDef.components || []);
  componentsRef.current = pageDef.components || [];

  const startDrag = useCallback((path, index, comp) => {
    if (path === null) {
      dragSourceRef.current = null;
      setDragSource(null);
    } else {
      const src = { path, index, comp };
      dragSourceRef.current = src;
      setDragSource(src);
    }
  }, []);

  const onDrop = useCallback((toPath, toIndex) => {
    const src = dragSourceRef.current;
    if (!src) return;

    const newComponents = performMove(componentsRef.current, src.path, src.index, toPath, toIndex);
    onChange({ ...pageDef, components: newComponents });
    dragSourceRef.current = null;
    setDragSource(null);
  }, [pageDef, onChange]);

  const handlePageChange = useCallback((newDef) => {
    onChange(newDef);
  }, [onChange]);

  const handleComponentsChange = useCallback((components) => {
    onChange({ ...pageDef, components });
  }, [pageDef, onChange]);

  const ctx = { dragSource, startDrag, onDrop };

  return (
    <DragCtx.Provider value={ctx}>
      <div className="ve">
        <PageSettings pageDef={pageDef} onChange={handlePageChange} />
        <div className="ve-section">
          <div className="ve-section__title">Components</div>
          <ComponentList
            components={pageDef.components || []}
            path={[]}
            onChange={handleComponentsChange}
          />
        </div>
      </div>
    </DragCtx.Provider>
  );
}
