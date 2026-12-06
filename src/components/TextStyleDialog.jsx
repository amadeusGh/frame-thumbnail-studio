import { useEffect, useRef, useState } from 'react';
import { Save, Download, Upload, Trash2, X, Pencil, Check, Plus } from 'lucide-react';
import { normalizeTextStyle, pickTextStyle } from '../lib/editor';
import { saveTextStyles } from '../lib/storage';
import { useFocusTrap } from '../lib/useFocusTrap';

export default function TextStyleDialog({
  currentStyle,
  onSave,
  onClose,
  onApply,
  styles,
  setStyles,
  editingStyleId = null,
}) {
  const [editingId, setEditingId] = useState(editingStyleId);
  const existingStyle = editingId ? styles.find((style) => style.id === editingId) : null;
  const [name, setName] = useState(existingStyle?.name || '');
  const [importJson, setImportJson] = useState('');
  const [error, setError] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const dialogRef = useRef(null);
  const deleteTimerRef = useRef(null);
  useFocusTrap(dialogRef);

  const isEditing = Boolean(editingId);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => () => clearTimeout(deleteTimerRef.current), []);

  const persist = async (nextStyles) => {
    setStyles(nextStyles);
    const ok = await saveTextStyles(nextStyles);
    if (!ok) {
      setStyles(styles);
      throw new Error('Could not save this style in the browser');
    }
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a style name');
      return;
    }
    const style = normalizeTextStyle({
      ...pickTextStyle(existingStyle || currentStyle || {}),
      id: editingId || crypto.randomUUID(),
      name: trimmed,
    });
    if (!style) {
      setError('Enter a style name');
      return;
    }
    setError(null);
    try {
      const nextStyles = isEditing
        ? styles.map((item) => (item.id === editingId ? style : item))
        : [...styles, style];
      await persist(nextStyles);
      onSave?.(style);
      onClose();
    } catch (saveError) {
      setError(saveError.message || 'Could not save this style');
    }
  };

  const handleExport = (style) => {
    if (!style) return;
    const blob = new Blob([JSON.stringify(style, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `text-style-${style.name.replace(/\s+/g, '-').toLowerCase()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const handleImport = async () => {
    try {
      const parsed = JSON.parse(importJson);
      const style = normalizeTextStyle({ ...parsed, id: crypto.randomUUID() });
      if (!style) throw new Error('Invalid style');
      await persist([...styles, style]);
      setImportJson('');
      setError(null);
      onApply?.(style);
    } catch {
      setError('Invalid style JSON — check the name, colors and numeric values');
    }
  };

  const startEdit = (style) => {
    setEditingId(style.id);
    setName(style.name);
    setError(null);
  };

  const startNew = () => {
    setEditingId(null);
    setName('');
    setError(null);
  };

  const handleDelete = async (id) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = setTimeout(() => setConfirmDeleteId(null), 3000);
      return;
    }
    clearTimeout(deleteTimerRef.current);
    setConfirmDeleteId(null);
    const nextStyles = styles.filter((style) => style.id !== id);
    try {
      await persist(nextStyles);
      if (editingId === id) startNew();
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this style');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="style-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Text style"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Text Style</span>
            <h2>{isEditing ? 'Edit Style' : 'Save as Style'}</h2>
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

        <div className="style-body">
          <label className="rename-field">
            <span className="control-label">Style name</span>
            <input
              className="text-input"
              value={name}
              maxLength={50}
              onChange={(event) => setName(event.target.value)}
              autoFocus
              placeholder="e.g. Main Title, Subtitle, Badge"
            />
          </label>

          {error ? (
            <div className="dialog-error" role="alert">
              {error}
            </div>
          ) : null}

          <div className="style-actions">
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <Save size={14} /> {isEditing ? 'Update' : 'Save'}
            </button>

            {isEditing ? (
              <>
                <button type="button" className="btn btn-secondary" onClick={startNew}>
                  <Plus size={14} /> New
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleExport(existingStyle)}
                >
                  <Download size={14} /> Export JSON
                </button>
              </>
            ) : null}

            <div className="import-block">
              <label className="control-label">Import style JSON</label>
              <div className="import-row">
                <textarea
                  className="textarea import-area"
                  rows={4}
                  value={importJson}
                  onChange={(event) => setImportJson(event.target.value)}
                  placeholder='{ "name": "My Style", "fontFamily": "Montserrat", "fontSize": 92, ... }'
                />
                <button type="button" className="btn btn-secondary" onClick={handleImport}>
                  <Upload size={14} /> Import
                </button>
              </div>
            </div>

            {styles.length > 0 && (
              <div className="saved-styles">
                <span className="control-label">Saved styles</span>
                <div className="style-chips">
                  {styles.map((style) => (
                    <div
                      key={style.id}
                      className={`style-chip ${editingId === style.id ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className="chip-apply"
                        title={`Apply ${style.name}`}
                        onClick={() => onApply?.(style)}
                      >
                        {style.name}
                      </button>
                      <button
                        type="button"
                        className="chip-edit"
                        title="Edit style"
                        aria-label={`Edit ${style.name}`}
                        onClick={() => startEdit(style)}
                      >
                        <Pencil size={10} />
                      </button>
                      <button
                        type="button"
                        className={`chip-delete ${confirmDeleteId === style.id ? 'is-confirm' : ''}`}
                        title={
                          confirmDeleteId === style.id ? 'Click again to delete' : 'Delete style'
                        }
                        aria-label={
                          confirmDeleteId === style.id
                            ? 'Confirm delete style'
                            : `Delete ${style.name}`
                        }
                        onClick={() => handleDelete(style.id)}
                      >
                        {confirmDeleteId === style.id ? <Check size={10} /> : <Trash2 size={10} />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
