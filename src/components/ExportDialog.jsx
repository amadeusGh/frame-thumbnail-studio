import { useEffect, useRef, useState } from 'react';
import { Clipboard, Download, Image as ImageIcon, Layers, X } from 'lucide-react';
import { ColorField, Segmented } from './ui';
import { useFocusTrap } from '../lib/useFocusTrap';
import { CANVAS_H, CANVAS_W } from '../lib/editor';
import { defaultExportName, normalizeExportFileName } from '../lib/exportThumbnail';

const FORMATS = [
  { value: 'png', label: 'PNG', hint: 'Lossless, transparency' },
  { value: 'jpg', label: 'JPG', hint: 'Smaller file' },
  { value: 'webp', label: 'WebP', hint: 'Modern compression' },
];

const JPG_BACKGROUNDS = [
  { value: 'white', label: 'White' },
  { value: 'transparent', label: 'Transparent' },
  { value: 'custom', label: 'Custom' },
];

export default function ExportDialog({
  selectedCount,
  selectionSize,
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
  const [fileName, setFileName] = useState(defaultExportName);
  const [jpgBackground, setJpgBackground] = useState('white');
  const [jpgColor, setJpgColor] = useState('#ffffff');
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const selection = scope === 'selection' && selectedCount > 0 ? selectionSize : null;
  const baseWidth = selection ? selection.w : CANVAS_W;
  const baseHeight = selection ? selection.h : CANVAS_H;
  const outputWidth = Math.round(baseWidth * scale);
  const outputHeight = Math.round(baseHeight * scale);
  const dimensions = `${outputWidth} × ${outputHeight}`;
  const requestedBackground =
    format === 'jpg' && scope === 'selection' ? { mode: jpgBackground, color: jpgColor } : null;
  const options = {
    format,
    scale,
    quality: quality / 100,
    selectedOnly: scope === 'selection',
    background: requestedBackground,
    fileName,
  };
  const busy = exporting || copying;
  const canCopy = !busy;
  const displayName = normalizeExportFileName(fileName, format);
  const fullSize = scale === 2 ? '2560 × 1440' : '1280 × 720';
  const selectionDims = selection
    ? `${Math.round(selection.w * scale)} × ${Math.round(selection.h * scale)}`
    : 'Nothing selected';

  const copyOptions = {
    format: 'png',
    scale,
    quality: 1,
    selectedOnly: scope === 'selection',
  };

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
            <span className="export-label">File name</span>
            <div className="file-name-row">
              <input
                className="text-input"
                value={fileName}
                maxLength={90}
                spellCheck={false}
                aria-label="File name"
                onChange={(event) => setFileName(event.target.value)}
              />
              <span className="file-name-ext">.{format}</span>
            </div>
            <span className="hint">
              Downloads as <b>{displayName}</b>
            </span>
          </div>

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
                  <small>{fullSize}</small>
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
                      ? `${selectedCount} ${selectedCount === 1 ? 'layer' : 'layers'} · ${selectionDims}`
                      : 'Nothing selected'}
                  </small>
                </span>
              </button>
            </div>
          </div>

          {format === 'jpg' && scope === 'selection' ? (
            <div className="export-section">
              <span className="export-label">JPG background</span>
              <Segmented
                value={jpgBackground}
                onChange={setJpgBackground}
                options={JPG_BACKGROUNDS}
              />
              {jpgBackground === 'custom' ? (
                <ColorField label="Custom color" value={jpgColor} onChange={setJpgColor} />
              ) : null}
              {jpgBackground === 'transparent' ? (
                <span className="hint">
                  JPG has no alpha channel, so transparent areas turn black.
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <footer className="export-foot">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!canCopy || (scope === 'selection' && !selectedCount)}
            title={
              scope === 'selection'
                ? 'Copy the selection as a PNG'
                : 'Copy the full canvas as a PNG'
            }
            onClick={() => onCopy(copyOptions)}
          >
            <Clipboard size={14} />
            {copying ? 'Copying…' : scope === 'selection' ? 'Copy selection' : 'Copy PNG'}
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
