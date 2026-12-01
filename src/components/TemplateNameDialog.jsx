import { useEffect, useState, useCallback } from 'react';
import { Save, X } from 'lucide-react';

export default function TemplateNameDialog({
  defaultName = 'My Template',
  onSave,
  onClose,
}) {
  const [name, setName] = useState(defaultName);

  const handleSave = useCallback(() => {
    const trimmed = name.trim();
    if (trimmed) onSave(trimmed);
    onClose();
  }, [name, onSave, onClose]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handleSave]);

  return (
    <div className="modal-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="template-name-dialog" role="dialog" aria-modal="true" aria-label="Save as template">
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Template</span>
            <h2>Save as template</h2>
          </div>
          <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="template-name-body">
          <label className="rename-field">
            <span className="control-label">Template name</span>
            <input
              className="text-input"
              value={name}
              maxLength={50}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              placeholder="e.g. MrBeast Classic, Tutorial, Review"
            />
          </label>
        </div>

        <footer className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Save size={14} /> Save
          </button>
        </footer>
      </section>
    </div>
  );
}