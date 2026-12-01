import { useEffect, useState } from 'react';
import { Plus, Trash2, X, Save, LayoutTemplate } from 'lucide-react';

export default function TemplateLibrary({
  templates,
  onApply,
  onSaveAsTemplate,
  onDelete,
  onClose,
}) {
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="template-dialog" role="dialog" aria-modal="true" aria-label="Layout templates">
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Templates</span>
            <h2>Layout templates</h2>
          </div>
          <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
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
              <article
                key={template.id}
                className="template-card"
                onMouseEnter={() => setHoveredId(template.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className="template-preview">
                  {template.thumb ? (
                    <img src={template.thumb} alt="" draggable={false} />
                  ) : (
                    <div className="template-preview-empty">
                      <LayoutTemplate size={24} />
                    </div>
                  )}
                  <span className="template-layer-count">{template.layers.length} layers</span>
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
                    {hoveredId === template.id && (
                      <button
                        type="button"
                        className="icon-btn template-delete"
                        title="Delete template"
                        onClick={(event) => { event.stopPropagation(); onDelete(template.id); }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
          <button
            type="button"
            className="template-card template-new"
            onClick={onSaveAsTemplate}
          >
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