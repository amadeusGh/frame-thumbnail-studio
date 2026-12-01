import { useEffect, useState } from 'react';
import { Save, Download, Upload, Trash2, X } from 'lucide-react';
import { loadTextStyles, saveTextStyles } from '../lib/storage';

export default function TextStyleDialog({
  currentStyle,
  onSave,
  onClose,
  onApply,
  styles,
  setStyles,
  editingStyleId = null,
}) {
  const isEditing = Boolean(editingStyleId);
  const existingStyle = isEditing ? styles.find(s => s.id === editingStyleId) : null;
  const [name, setName] = useState(existingStyle?.name || '');
  const [importJson, setImportJson] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const styleId = isEditing ? editingStyleId : crypto.randomUUID();
    const style = { ...(existingStyle || currentStyle), id: styleId, name: trimmed };
    const nextStyles = isEditing
      ? styles.map((s) => (s.id === styleId ? style : s))
      : [...styles, style];
    setStyles(nextStyles);
    await saveTextStyles(nextStyles);
    onSave(style);
    onClose();
  };

  const handleExport = (style) => {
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
      if (!parsed.name) throw new Error('Invalid style');
      const style = { ...parsed, id: parsed.id || crypto.randomUUID() };
      const nextStyles = [...styles, style];
      setStyles(nextStyles);
      await saveTextStyles(nextStyles);
      setImportJson('');
      onApply(style);
    } catch {
      alert('Invalid JSON');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this style?')) return;
    const nextStyles = styles.filter((s) => s.id !== id);
    setStyles(nextStyles);
    await saveTextStyles(nextStyles);
    if (currentStyle?.id === id) onClose();
  };

  return (
    <div className="modal-backdrop" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="style-dialog" role="dialog" aria-modal="true" aria-label="Text style">
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Text Style</span>
            <h2>{isEditing ? 'Edit Style' : 'Save as Style'}</h2>
          </div>
          <button type="button" className="icon-btn" title="Close" aria-label="Close" onClick={onClose}>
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

          <div className="style-actions">
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              <Save size={14} /> {isEditing ? 'Update' : 'Save'}
            </button>

            {isEditing && (
              <button type="button" className="btn btn-secondary" onClick={() => handleExport(existingStyle)}>
                <Download size={14} /> Export JSON
              </button>
            )}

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
                    <button
                      key={style.id}
                      type="button"
                      className={`style-chip ${isEditing && editingStyleId === style.id ? 'active' : ''}`}
                      onClick={() => onApply(style)}
                    >
                      <span className="chip-name">{style.name}</span>
                      {isEditing && editingStyleId === style.id && (
                        <button
                          type="button"
                          className="chip-delete"
                          onClick={(event) => { event.stopPropagation(); handleDelete(style.id); }}
                          aria-label="Delete style"
                        >
                          <Trash2 size={10} />
                        </button>
                      )}
                    </button>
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