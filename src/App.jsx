import { useState, useEffect, useCallback } from 'react';
import { parseHash, writeHash, getShareUrl, onHashChange } from './hashParser';
import { validateAll, getDefaultValues } from './validation';
import { ProtoComponent } from './Components';
import VisualEditor from './VisualEditor';

/* ==================== Edit Panel ==================== */
function EditPanel({ pageDef, onApply, onClose }) {
  const [mode, setMode] = useState('visual'); // 'visual' | 'json'
  const [draft, setDraft] = useState(() => JSON.parse(JSON.stringify(pageDef)));
  const [json, setJson] = useState(() => JSON.stringify(pageDef, null, 2));
  const [jsonError, setJsonError] = useState(null);
  const [copied, setCopied] = useState(false);

  // Sync JSON text when switching to JSON mode
  const switchMode = (newMode) => {
    if (newMode === 'json') {
      setJson(JSON.stringify(draft, null, 2));
      setJsonError(null);
    } else if (newMode === 'visual') {
      try {
        const parsed = JSON.parse(json);
        setDraft(parsed);
        setJsonError(null);
      } catch (e) {
        setJsonError(e.message);
        return; // Don't switch if JSON is invalid
      }
    }
    setMode(newMode);
  };

  const handleApply = () => {
    if (mode === 'json') {
      try {
        const parsed = JSON.parse(json);
        setJsonError(null);
        onApply(parsed);
      } catch (e) {
        setJsonError(e.message);
      }
    } else {
      onApply(draft);
    }
  };

  const handleCopy = () => {
    try {
      const def = mode === 'json' ? JSON.parse(json) : draft;
      const url = getShareUrl(def);
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    } catch (e) {
      setJsonError(e.message);
    }
  };

  return (
    <div className="edit-panel">
      <div className="edit-panel__header">
        <h3>Edit Mode</h3>
        <div className="edit-panel__tabs">
          <button
            className={`edit-panel__tab ${mode === 'visual' ? 'edit-panel__tab--active' : ''}`}
            onClick={() => switchMode('visual')}
          >Visual</button>
          <button
            className={`edit-panel__tab ${mode === 'json' ? 'edit-panel__tab--active' : ''}`}
            onClick={() => switchMode('json')}
          >JSON</button>
        </div>
        <button className="edit-panel__close" onClick={onClose}>&times;</button>
      </div>
      <div className="edit-panel__body">
        {mode === 'visual' ? (
          <VisualEditor pageDef={draft} onChange={setDraft} />
        ) : (
          <>
            <textarea
              className={`edit-panel__json ${jsonError ? 'edit-panel__json--error' : ''}`}
              value={json}
              onChange={(e) => {
                setJson(e.target.value);
                setJsonError(null);
              }}
              spellCheck={false}
            />
            {jsonError && <div className="edit-panel__error">JSON Error: {jsonError}</div>}
          </>
        )}
      </div>
      <div className="edit-panel__actions">
        <button className="ve-btn ve-btn--share" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy Share URL'}
        </button>
        <button className="btn btn--primary" onClick={handleApply}>Apply</button>
      </div>
    </div>
  );
}

/* ==================== Sidebar ==================== */
function Sidebar({ sidebar }) {
  if (!sidebar) return null;
  return (
    <aside className="sidebar">
      {sidebar.title && <div className="sidebar__title">{sidebar.title}</div>}
      <div className="sidebar__steps">
        {(sidebar.steps || []).map((step, idx) => (
          <div key={idx} className={`sidebar__step sidebar__step--${step.status || 'upcoming'}`}>
            <div className="sidebar__step-dot">
              {step.status === 'completed' ? '✓' : idx + 1}
            </div>
            <span>{step.label}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}

/* ==================== Empty State ==================== */
function EmptyState({ onOpen }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">📋</div>
      <div className="empty-state__title">Menora Proto</div>
      <div className="empty-state__text">
        No page definition found. Add a JSON definition after # in the URL, or open the editor.
      </div>
      <button className="btn btn--primary" onClick={onOpen}>Open Editor</button>
    </div>
  );
}

/* ==================== Toast ==================== */
function Toast({ message }) {
  if (!message) return null;
  return <div className="toast">{message}</div>;
}

/* ==================== Main App ==================== */
export default function App() {
  const [pageDef, setPageDef] = useState(() => parseHash());
  const [values, setValues] = useState(() => {
    const def = parseHash();
    return def ? getDefaultValues(def.components || []) : {};
  });
  const [errors, setErrors] = useState({});
  const [editOpen, setEditOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Subscribe to hash changes
  const loadFromHash = useCallback(() => {
    const def = parseHash();
    if (def) {
      setPageDef(def);
      setValues(getDefaultValues(def.components || []));
      setErrors({});
    } else {
      setPageDef(null);
    }
  }, []);

  useEffect(() => {
    return onHashChange(loadFromHash);
  }, [loadFromHash]);

  // Sync browser tab title with page definition
  useEffect(() => {
    document.title = pageDef?.title
      ? `${pageDef.title} | Menora Proto`
      : 'Menora Proto';
  }, [pageDef?.title]);

  // Field change handler
  const handleChange = useCallback((id, value) => {
    setValues((prev) => ({ ...prev, [id]: value }));
    // Clear error on change
    setErrors((prev) => {
      if (prev[id]) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return prev;
    });
  }, []);

  // Action handler (validate, etc.)
  const handleAction = useCallback((action) => {
    if (action === 'validate' && pageDef) {
      const errs = validateAll(pageDef.components || [], values);
      setErrors(errs);

      if (Object.keys(errs).length > 0) {
        // Scroll to first error
        const firstErrorId = Object.keys(errs)[0];
        const el = document.querySelector(`[data-field-id="${firstErrorId}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });

        setToast('יש לתקן את השגיאות לפני שליחה');
        setTimeout(() => setToast(null), 3000);
      } else {
        setToast('הטופס תקין - נשלח בהצלחה ✓');
        setTimeout(() => setToast(null), 3000);
      }
    }
  }, [pageDef, values]);

  // Submit handler (top-level submit button)
  const handleSubmit = useCallback(() => {
    if (pageDef?.submitAction !== 'none') {
      handleAction('validate');
    }
  }, [pageDef, handleAction]);

  // Edit panel handlers
  const handleApply = useCallback((newDef) => {
    writeHash(newDef);
    setPageDef(newDef);
    setValues(getDefaultValues(newDef.components || []));
    setErrors({});
    setEditOpen(false);
  }, []);

  // Empty state
  if (!pageDef) {
    return (
      <>
        <EmptyState onOpen={() => setEditOpen(true)} />
        {editOpen && (
          <EditPanel
            pageDef={{ title: 'כותרת', components: [] }}
            onApply={handleApply}
            onClose={() => setEditOpen(false)}
          />
        )}
      </>
    );
  }

  const layout = pageDef.layout || 'card';
  const components = pageDef.components || [];

  // Wrap each component with data-field-id for scroll targeting
  const renderComponent = (comp, idx) => (
    <div key={comp.id || `comp-${idx}`} data-field-id={comp.id || ''}>
      <ProtoComponent
        comp={comp}
        values={values}
        errors={errors}
        onChange={handleChange}
        onAction={handleAction}
      />
    </div>
  );

  // Page content
  const pageContent = (
    <>
      <div className="page-logo">
        <img className="page-logo__img" src="/menora-logo.svg" alt="מנורה מבטחים" height="25" />
      </div>
      {(pageDef.title || pageDef.subtitle) && (
        <div className="page-header">
          {pageDef.title && <h1 className="page-header__title heading-with-rule">{pageDef.title}</h1>}
          {pageDef.subtitle && <p className="page-header__subtitle typo-subtitle2">{pageDef.subtitle}</p>}
        </div>
      )}
      <div className="component-stack">
        {components.map(renderComponent)}
      </div>
      {pageDef.submitLabel !== '' && (
        <div className="submit-area">
          <button className="btn btn--primary" onClick={handleSubmit}>
            {pageDef.submitLabel || 'שליחה'}
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      {layout === 'sidebar' ? (
        <div className="page-wrapper page-wrapper--sidebar">
          <Sidebar sidebar={pageDef.sidebar} />
          <div className="sidebar-content">
            <div className="page-card">
              {pageContent}
            </div>
          </div>
        </div>
      ) : layout === 'full' ? (
        <div className="page-wrapper page-wrapper--full">
          {pageContent}
        </div>
      ) : (
        <div className="page-wrapper page-wrapper--card">
          <div className="page-card">
            {pageContent}
          </div>
        </div>
      )}

      {/* Edit toggle button */}
      <button className="edit-toggle" onClick={() => setEditOpen(!editOpen)} title="Edit Mode">
        ✎
      </button>

      {/* Edit panel */}
      {editOpen && (
        <EditPanel
          pageDef={pageDef}
          onApply={handleApply}
          onClose={() => setEditOpen(false)}
        />
      )}

      {/* Toast */}
      <Toast message={toast} />
    </>
  );
}
