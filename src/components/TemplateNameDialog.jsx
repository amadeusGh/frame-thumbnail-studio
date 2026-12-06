import { useEffect, useRef, useState, useCallback } from 'react';
import { Save, X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

export default function TemplateNameDialog({ defaultName = 'My Template', onSave, onClose }) {
  const [name, setName] = useState(defaultName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  const handleSave = useCallback(async () => {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a template name');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const ok = await onSave(trimmed);
      if (ok === false) throw new Error('Could not save template');
      onClose();
    } catch (saveError) {
      setError(saveError?.message || 'Could not save template');
    } finally {
      setSaving(false);
    }
  }, [name, onSave, onClose, saving]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, handleSave, saving]);

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && !saving && onClose()}
    >
      <section
        className="template-name-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Save as template"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Template</span>
            <h2>Save as template</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Close"
            aria-label="Close"
            onClick={onClose}
            disabled={saving}
          >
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
          {error ? (
            <div className="dialog-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>

        <footer className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={14} /> {saving ? 'Saving…' : 'Save'}
          </button>
        </footer>
      </section>
    </div>
  );
}
