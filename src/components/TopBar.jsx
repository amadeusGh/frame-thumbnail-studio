import {
  Archive,
  Download,
  Eye,
  EyeOff,
  FilePlus,
  FolderOpen,
  Frame,
  HelpCircle,
  LayoutTemplate,
  Redo2,
  Save,
  Search,
  Undo2,
} from 'lucide-react';

const SAVE_LABELS = {
  loading: 'Loading…',
  saving: 'Saving…',
  saved: 'Saved',
  error: 'Not saved',
};

const SAVE_TITLES = {
  loading: 'Looking for a saved project…',
  saving: 'Saving to this browser…',
  saved: 'Autosaved in this browser',
  error: 'Autosave failed — save a project file to keep your work',
};

export default function TopBar({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onExport,
  exporting,
  onNewProject,
  onOpenProject,
  onSaveProject,
  onProjects,
  onTemplates,
  saveState,
  preview,
  onTogglePreview,
  onSearchPreview,
  onShowHotkeys,
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">f</span>
        <div className="brand-text">
          <span className="brand-name">
            frame<span className="brand-dot">.</span>
          </span>
          <span className="brand-tag">thumbnail studio</span>
        </div>
      </div>

      <div className="canvas-meta-pill">
        <Frame size={13} />
        <span>16:9</span>
        <i />
        <span>1280 × 720</span>
      </div>

      <div className="topbar-actions">
        <div className="project-group" role="group" aria-label="Project">
          <button
            type="button"
            className="icon-btn"
            title="New project"
            aria-label="New project"
            onClick={onNewProject}
          >
            <FilePlus size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Open project (.json)"
            aria-label="Open project"
            onClick={onOpenProject}
          >
            <FolderOpen size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Save project (.json)"
            aria-label="Save project"
            onClick={onSaveProject}
          >
            <Save size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Projects and backups"
            aria-label="Projects"
            onClick={onProjects}
          >
            <Archive size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Templates"
            aria-label="Templates"
            onClick={onTemplates}
          >
            <LayoutTemplate size={15} />
          </button>
        </div>

        <button
          type="button"
          className="btn btn-secondary preview-toggle"
          title="Check how your thumbnail looks on a YouTube search page"
          onClick={onSearchPreview}
        >
          <Search size={15} />
          <span>CTR check</span>
          <kbd className="btn-kbd">C</kbd>
        </button>

        <button
          type="button"
          className={`btn btn-secondary preview-toggle ${preview ? 'active' : ''}`}
          title="Toggle the YouTube interface preview · P"
          aria-pressed={preview}
          onClick={onTogglePreview}
        >
          {preview ? <EyeOff size={15} /> : <Eye size={15} />}
          <span>Preview</span>
          <kbd className="btn-kbd">P</kbd>
        </button>

        <button
          type="button"
          className="icon-btn help-btn"
          title="Keyboard shortcuts · ?"
          aria-label="Keyboard shortcuts"
          onClick={onShowHotkeys}
        >
          <HelpCircle size={15} />
        </button>

        <span
          className={`save-state ${saveState || 'saved'}`}
          title={SAVE_TITLES[saveState] || SAVE_TITLES.saved}
        >
          <span className="save-dot" />
          {SAVE_LABELS[saveState] || SAVE_LABELS.saved}
        </span>

        <div className="history-group">
          <button
            type="button"
            className="icon-btn"
            title="Undo · Ctrl Z"
            disabled={!canUndo}
            onClick={onUndo}
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Redo · Ctrl Shift Z"
            disabled={!canRedo}
            onClick={onRedo}
          >
            <Redo2 size={15} />
          </button>
        </div>
        <button
          type="button"
          className={`btn btn-primary export-btn ${exporting ? 'is-loading' : ''}`}
          title="Export PNG, JPG or WebP"
          onClick={onExport}
          disabled={exporting}
        >
          {exporting ? <span className="spinner" /> : <Download size={15} />}
          {exporting ? 'Preparing…' : 'Export'}
        </button>
      </div>
    </header>
  );
}
