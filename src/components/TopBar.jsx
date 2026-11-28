import { Download, Frame, Redo2, Undo2 } from 'lucide-react';

export default function TopBar({ canUndo, canRedo, onUndo, onRedo, onExport, exporting }) {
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
          onClick={onExport}
          disabled={exporting}
        >
          {exporting ? <span className="spinner" /> : <Download size={15} />}
          {exporting ? 'Preparing…' : 'Download PNG'}
        </button>
      </div>
    </header>
  );
}
