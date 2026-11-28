import { ChevronDown, ChevronUp, Eye, EyeOff, ImagePlus, Layers, Type } from 'lucide-react';
import { backgroundCss, layerLabel } from '../lib/editor';

export default function LayersPanel({
  layers,
  background,
  selectedId,
  onSelect,
  onToggleVisibility,
  onMove,
  onAddText,
  onAddImage,
}) {
  const ordered = [...layers].reverse();

  return (
    <aside className="panel layers-panel">
      <div className="panel-head">
        <div className="panel-title">
          <Layers size={14} />
          <span>Layers</span>
          <span className="count-badge">{layers.length}</span>
        </div>
      </div>

      <div className="add-row">
        <button type="button" className="btn btn-secondary add-btn" onClick={onAddText}>
          <Type size={14} /> Text
        </button>
        <button type="button" className="btn btn-secondary add-btn" onClick={onAddImage}>
          <ImagePlus size={14} /> Image
        </button>
      </div>

      <div className="layers-list">
        {ordered.length === 0 ? (
          <div className="layers-empty">
            <span className="layers-empty-icon">
              <Layers size={17} />
            </span>
            <p>Nothing here yet</p>
            <span>Add text or an image</span>
          </div>
        ) : (
          ordered.map((layer) => {
            const index = layers.findIndex((item) => item.id === layer.id);
            const isTop = index === layers.length - 1;
            const isBottom = index === 0;
            return (
              <div
                key={layer.id}
                className={`layer-row ${selectedId === layer.id ? 'selected' : ''} ${
                  layer.hidden ? 'is-hidden' : ''
                }`}
              >
                <button
                  type="button"
                  className="icon-btn eye-btn"
                  title={layer.hidden ? 'Show layer' : 'Hide layer'}
                  onClick={() => onToggleVisibility(layer.id)}
                >
                  {layer.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>

                <button type="button" className="layer-main" onClick={() => onSelect(layer.id)}>
                  {layer.type === 'text' ? (
                    <span
                      className="layer-thumb text-thumb"
                      style={{ fontFamily: `"${layer.fontFamily}", sans-serif` }}
                    >
                      Aa
                    </span>
                  ) : (
                    <span className="layer-thumb image-thumb">
                      <img src={layer.src} alt="" draggable={false} />
                    </span>
                  )}
                  <span className="layer-meta">
                    <span className="layer-name">{layerLabel(layer)}</span>
                    <span className="layer-kind">{layer.type === 'text' ? 'Text' : 'Image'}</span>
                  </span>
                </button>

                <div className="layer-order">
                  <button
                    type="button"
                    className="icon-btn"
                    title="Move up"
                    disabled={isTop}
                    onClick={() => onMove(layer.id, 1)}
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Move down"
                    disabled={isBottom}
                    onClick={() => onMove(layer.id, -1)}
                  >
                    <ChevronDown size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="panel-foot">
        <button
          type="button"
          className={`canvas-row ${selectedId === null ? 'selected' : ''}`}
          onClick={() => onSelect(null)}
        >
          <span
            className="canvas-thumb"
            style={{ background: backgroundCss(background) }}
            aria-hidden="true"
          >
            <span />
          </span>
          <span className="canvas-row-text">
            <span>Canvas background</span>
            <small>16:9 · 1280 × 720</small>
          </span>
        </button>
        <div className="shortcut-hint">
          <span>⌘/Ctrl Z — undo</span>
          <span>Del — delete</span>
        </div>
      </div>
    </aside>
  );
}
