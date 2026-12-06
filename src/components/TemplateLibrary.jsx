import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X, LayoutTemplate, Check } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

export default function TemplateLibrary({
  templates,
  onApply,
  onSaveAsTemplate,
  onDelete,
  onClose,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const dialogRef = useRef(null);
  const timerRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const requestDelete = (id) => {
    if (confirmDeleteId === id) {
      clearTimeout(timerRef.current);
      setConfirmDeleteId(null);
      onDelete(id);
      return;
    }
    setConfirmDeleteId(id);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setConfirmDeleteId(null), 3000);
  };

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="template-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Layout templates"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Templates</span>
            <h2>Layout templates</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="template-grid">
          {templates.length === 0 ? (
            <div className="templates-empty">
              <LayoutTemplate size={48} />
              <p>No templates yet</p>
              <span>Create a composition and save it as a template</span>
            </div>
          ) : (
            templates.map((template) => (
              <article key={template.id} className="template-card">
                <div className="template-preview">
                  {template.thumb ? (
                    <img src={template.thumb} alt="" draggable={false} />
                  ) : (
                    <div className="template-preview-empty">
                      <LayoutTemplate size={24} />
                    </div>
                  )}
                  <span className="template-layer-count">
                    {template.layers?.length || 0} layers
                  </span>
                </div>
                <div className="template-info">
                  <h3>{template.name}</h3>
                  <div className="template-actions">
                    <button
                      type="button"
                      className="icon-btn template-use"
                      title="Use template"
                      onClick={() => onApply(template)}
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn template-delete ${confirmDeleteId === template.id ? 'is-confirm' : ''}`}
                      title={
                        confirmDeleteId === template.id
                          ? 'Click again to delete'
                          : 'Delete template'
                      }
                      aria-label={
                        confirmDeleteId === template.id
                          ? 'Confirm delete template'
                          : 'Delete template'
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        requestDelete(template.id);
                      }}
                    >
                      {confirmDeleteId === template.id ? <Check size={13} /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
          <button type="button" className="template-card template-new" onClick={onSaveAsTemplate}>
            <div className="template-preview">
              <div className="template-new-icon">
                <Plus size={28} />
              </div>
            </div>
            <div className="template-info">
              <h3>Save as template</h3>
              <span>Save current composition</span>
            </div>
          </button>
        </div>

        <footer className="modal-foot">
          <span>Templates are stored locally in this browser.</span>
        </footer>
      </section>
    </div>
  );
}
