import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FolderOpen, History, Pencil, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

function formatWhen(value) {
  const time = Number(value);
  if (!Number.isFinite(time) || time <= 0) return 'Unknown';
  return new Date(time).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function layerLabel(count) {
  return `${count} ${count === 1 ? 'layer' : 'layers'}`;
}

export default function ProjectsDialog({
  projects,
  loading,
  autosavedAt,
  backup,
  saving,
  onSaveAs,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
  onRestoreBackup,
  onClose,
}) {
  const [name, setName] = useState('Untitled project');
  const [error, setError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const deleteTimer = useRef(null);
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (editingId) {
        setEditingId(null);
        return;
      }
      if (!saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingId, onClose, saving]);

  useEffect(() => () => clearTimeout(deleteTimer.current), []);

  const submitSave = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError(null);
    try {
      await onSaveAs(name);
      setName('Untitled project');
    } catch (saveError) {
      setError(saveError?.message || 'Could not save project');
    }
  };

  const startRename = (project) => {
    setEditingId(project.id);
    setDraftName(project.name);
    setConfirmDeleteId(null);
  };

  const commitRename = async (project) => {
    const next = draftName.trim();
    setEditingId(null);
    if (!next || next === project.name) return;
    const ok = await onRename(project.id, next);
    if (!ok) setError('Could not rename project');
  };

  const requestDelete = (id) => {
    if (confirmDeleteId === id) {
      clearTimeout(deleteTimer.current);
      setConfirmDeleteId(null);
      onDelete(id);
      return;
    }
    setConfirmDeleteId(id);
    clearTimeout(deleteTimer.current);
    deleteTimer.current = setTimeout(() => setConfirmDeleteId(null), 3000);
  };

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && !saving && onClose()}
    >
      <section
        className="projects-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Projects and backups"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Projects</span>
            <h2>Project library</h2>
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

        <div className="projects-body">
          <form className="project-save-card" onSubmit={submitSave}>
            <div className="project-save-text">
              <span className="control-label">Save current composition</span>
              <span className="hint">Stored in this browser with its own name and preview.</span>
            </div>
            <div className="project-save-row">
              <input
                className="text-input"
                value={name}
                maxLength={60}
                onChange={(event) => setName(event.target.value)}
                aria-label="Project name"
                placeholder="Project name"
              />
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={14} />
                {saving ? 'Saving…' : 'Save project'}
              </button>
            </div>
            {error ? (
              <div className="dialog-error" role="alert">
                {error}
              </div>
            ) : null}
          </form>

          <section className="project-recovery" aria-label="Autosave and backup">
            <div className="project-recovery-icon" aria-hidden="true">
              <History size={16} />
            </div>
            <div className="project-recovery-text">
              <b>Autosave recovery</b>
              <span>
                Current work autosaved {autosavedAt ? formatWhen(autosavedAt) : 'in this browser'}
                {backup
                  ? ` · Previous version from ${formatWhen(backup.savedAt || backup.backedUpAt)}`
                  : ' · A previous version appears after a few minutes of editing.'}
              </span>
            </div>
            {backup ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onRestoreBackup(backup)}
                disabled={saving}
              >
                <RotateCcw size={14} />
                Restore previous
              </button>
            ) : null}
          </section>

          <div className="project-list-head">
            <span className="export-label">Saved projects</span>
            <span className="project-count">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'}
            </span>
          </div>

          {loading ? (
            <div className="project-empty">Loading projects…</div>
          ) : projects.length === 0 ? (
            <div className="project-empty">
              <FolderOpen size={36} />
              <p>No saved projects yet</p>
              <span>Give the current composition a name above to keep a snapshot here.</span>
            </div>
          ) : (
            <div className="project-list">
              {projects.map((project) => (
                <article key={project.id} className="project-card">
                  <div className="project-thumb">
                    {project.thumb ? (
                      <img src={project.thumb} alt="" draggable={false} />
                    ) : (
                      <div className="project-thumb-empty" aria-hidden="true">
                        <FolderOpen size={20} />
                      </div>
                    )}
                  </div>
                  <div className="project-info">
                    {editingId === project.id ? (
                      <div className="project-rename-row">
                        <input
                          className="text-input"
                          value={draftName}
                          maxLength={60}
                          autoFocus
                          aria-label={`Rename ${project.name}`}
                          onChange={(event) => setDraftName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                              event.preventDefault();
                              commitRename(project);
                            }
                            if (event.key === 'Escape') {
                              event.preventDefault();
                              setEditingId(null);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          title="Save name"
                          aria-label="Save name"
                          onClick={() => commitRename(project)}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Cancel rename"
                          aria-label="Cancel rename"
                          onClick={() => setEditingId(null)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="project-name"
                        title="Rename project"
                        onClick={() => startRename(project)}
                      >
                        {project.name}
                      </button>
                    )}
                    <span className="project-meta">
                      {layerLabel(project.doc.layers.length)} · {formatWhen(project.updatedAt)}
                    </span>
                  </div>
                  <div className="project-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title="Open project"
                      aria-label={`Open ${project.name}`}
                      onClick={() => onOpen(project)}
                    >
                      <FolderOpen size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Rename project"
                      aria-label={`Rename ${project.name}`}
                      onClick={() => startRename(project)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Duplicate project"
                      aria-label={`Duplicate ${project.name}`}
                      onClick={() => onDuplicate(project.id)}
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className={`icon-btn project-delete ${
                        confirmDeleteId === project.id ? 'is-confirm' : ''
                      }`}
                      title={
                        confirmDeleteId === project.id ? 'Click again to delete' : 'Delete project'
                      }
                      aria-label={
                        confirmDeleteId === project.id
                          ? `Confirm delete ${project.name}`
                          : `Delete ${project.name}`
                      }
                      onClick={() => requestDelete(project.id)}
                    >
                      {confirmDeleteId === project.id ? <Check size={14} /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <footer className="modal-foot">
          <span>Projects are local snapshots. Save a .json file for a portable backup.</span>
        </footer>
      </section>
    </div>
  );
}
