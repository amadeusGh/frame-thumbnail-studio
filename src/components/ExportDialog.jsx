import { useEffect, useRef, useState } from 'react';
import { Clipboard, Download, Image as ImageIcon, Layers, X } from 'lucide-react';
import { Segmented } from './ui';
import { useFocusTrap } from '../lib/useFocusTrap';

const FORMATS = [
  { value: 'png', label: 'PNG', hint: 'Lossless, transparency' },
  { value: 'jpg', label: 'JPG', hint: 'Smaller file' },
  { value: 'webp', label: 'WebP', hint: 'Modern compression' },
];

export default function ExportDialog({
  selectedCount,
  exporting,
  copying,
  onClose,
  onExport,
  onCopy,
}) {
  const [format, setFormat] = useState('png');
  const [scale, setScale] = useState(1);
  const [quality, setQuality] = useState(92);
  const [scope, setScope] = useState('canvas');
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const options = {
    format,
    scale,
    quality: quality / 100,
    selectedOnly: scope === 'selection',
  };
  const busy = exporting || copying;
  const canCopy = format === 'png' && scope === 'canvas';
  const dimensions = scale === 2 ? '2560 × 1440' : '1280 × 720';

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="export-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Export image"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Export</span>
            <h2>Save your frame</h2>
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

        <div className="export-body">
          <div className="export-section">
            <span className="export-label">Format</span>
            <div className="format-grid">
              {FORMATS.map((item) => (
                <button
                  type="button"
                  key={item.value}
                  className={`format-card ${format === item.value ? 'active' : ''}`}
                  onClick={() => setFormat(item.value)}
                >
                  <b>{item.label}</b>
                  <small>{item.hint}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="export-section">
            <span className="export-label">Size</span>
            <Segmented
              value={scale}
              onChange={setScale}
              options={[
                { value: 1, label: '1× · 1280 × 720' },
                { value: 2, label: '2× · 2560 × 1440' },
              ]}
            />
          </div>

          {format !== 'png' ? (
            <div className="export-section">
              <div className="export-label-row">
                <span className="export-label">Quality</span>
                <b>{quality}%</b>
              </div>
              <input
                className="export-range"
                type="range"
                min="40"
                max="100"
                value={quality}
                onChange={(event) => setQuality(Number(event.target.value))}
              />
            </div>
          ) : null}

          <div className="export-section">
            <span className="export-label">Area</span>
            <div className="scope-grid">
              <button
                type="button"
                className={`scope-card ${scope === 'canvas' ? 'active' : ''}`}
                onClick={() => setScope('canvas')}
              >
                <ImageIcon size={15} />
                <span>
                  <b>Full canvas</b>
                  <small>{dimensions}</small>
                </span>
              </button>
              <button
                type="button"
                className={`scope-card ${scope === 'selection' ? 'active' : ''}`}
                disabled={!selectedCount}
                onClick={() => setScope('selection')}
              >
                <Layers size={15} />
                <span>
                  <b>Selection</b>
                  <small>
                    {selectedCount
                      ? `${selectedCount} ${selectedCount === 1 ? 'layer' : 'layers'}`
                      : 'Nothing selected'}
                  </small>
                </span>
              </button>
            </div>
          </div>
        </div>

        <footer className="export-foot">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!canCopy || busy}
            title={
              canCopy
                ? 'Copy full canvas as PNG'
                : 'Clipboard copy is available for full-canvas PNG'
            }
            onClick={() => onCopy({ format: 'png', scale, quality: 1, selectedOnly: false })}
          >
            <Clipboard size={14} />
            {copying ? 'Copying…' : 'Copy PNG'}
          </button>
          <div className="export-foot-right">
            <span className="export-summary">
              {format.toUpperCase()} · {dimensions}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || (scope === 'selection' && !selectedCount)}
              onClick={() => onExport(options)}
            >
              <Download size={14} />
              {exporting ? 'Rendering…' : 'Export'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
