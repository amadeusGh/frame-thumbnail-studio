import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Check, X } from 'lucide-react';
import { STICKER_LIBRARY, svgDataUrl } from '../lib/editor';
import { useFocusTrap } from '../lib/useFocusTrap';

const CATEGORIES = ['All', 'Shapes', 'Labels', 'Emoji', 'Accents'];

export default function StickerLibrary({ onAdd, onClose }) {
  const [category, setCategory] = useState('All');
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);
  const stickers = STICKER_LIBRARY.filter(
    (sticker) => category === 'All' || sticker.category === category,
  );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sticker-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Sticker library"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Library</span>
            <h2>Stickers & shapes</h2>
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

        <div className="sticker-tabs" role="tablist" aria-label="Sticker categories">
          {CATEGORIES.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={category === item}
              className={category === item ? 'active' : ''}
              key={item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="sticker-grid">
          {stickers.map((sticker) => (
            <button
              type="button"
              className="sticker-tile"
              key={sticker.id}
              onClick={() => onAdd({ ...sticker, src: svgDataUrl(sticker.svg) })}
              title={`Add ${sticker.name}`}
            >
              <span className="sticker-preview">
                <img src={svgDataUrl(sticker.svg)} alt="" draggable={false} />
              </span>
              <span className="sticker-name">{sticker.name}</span>
              <Check size={13} className="sticker-add" />
            </button>
          ))}
        </div>

        <footer className="modal-foot">
          <span>SVG stickers stay editable as regular image layers.</span>
          <ArrowDownToLine size={14} />
        </footer>
      </section>
    </div>
  );
}
