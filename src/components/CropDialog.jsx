import { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, RotateCw, X } from 'lucide-react';
import { CROP_RATIOS, clamp } from '../lib/editor';
import { rotateImageData } from '../lib/exportThumbnail';
import { useFocusTrap } from '../lib/useFocusTrap';

const MIN_SIZE = 0.04;

const HANDLES = [
  { id: 'nw', cursor: 'nwse-resize' },
  { id: 'n', cursor: 'ns-resize' },
  { id: 'ne', cursor: 'nesw-resize' },
  { id: 'e', cursor: 'ew-resize' },
  { id: 'se', cursor: 'nwse-resize' },
  { id: 's', cursor: 'ns-resize' },
  { id: 'sw', cursor: 'nesw-resize' },
  { id: 'w', cursor: 'ew-resize' },
];

const FULL_CROP = { x: 0, y: 0, w: 1, h: 1 };

function initialCrop(crop) {
  if (!crop) return { ...FULL_CROP };
  const x = clamp(Number(crop.x) || 0, 0, 0.99);
  const y = clamp(Number(crop.y) || 0, 0, 0.99);
  const w = clamp(Number(crop.w) || 1, MIN_SIZE, 1 - x);
  const h = clamp(Number(crop.h) || 1, MIN_SIZE, 1 - y);
  return { x, y, w, h };
}

function resizeFree(origin, handle, dx, dy) {
  let left = origin.x;
  let top = origin.y;
  let right = origin.x + origin.w;
  let bottom = origin.y + origin.h;

  if (handle.includes('w')) left = clamp(origin.x + dx, 0, right - MIN_SIZE);
  if (handle.includes('e')) right = clamp(origin.x + origin.w + dx, left + MIN_SIZE, 1);
  if (handle.includes('n')) top = clamp(origin.y + dy, 0, bottom - MIN_SIZE);
  if (handle.includes('s')) bottom = clamp(origin.y + origin.h + dy, top + MIN_SIZE, 1);

  return { x: left, y: top, w: right - left, h: bottom - top };
}

function resizeRatio(origin, handle, dx, dy, ratio) {
  const horizontal = handle.includes('e') || handle.includes('w');
  const vertical = handle.includes('n') || handle.includes('s');
  let w = origin.w;
  let h = origin.h;

  if (horizontal) {
    const delta = handle.includes('e') ? dx : -dx;
    w = Math.max(MIN_SIZE, origin.w + delta);
    h = w / ratio;
  } else if (vertical) {
    const delta = handle.includes('s') ? dy : -dy;
    h = Math.max(MIN_SIZE, origin.h + delta);
    w = h * ratio;
  }

  if (w > 1) {
    w = 1;
    h = w / ratio;
  }
  if (h > 1) {
    h = 1;
    w = h * ratio;
  }
  if (w < MIN_SIZE) {
    w = MIN_SIZE;
    h = w / ratio;
  }
  if (h < MIN_SIZE) {
    h = MIN_SIZE;
    w = h * ratio;
  }

  let x;
  let y;
  if (horizontal) {
    x = handle.includes('w') ? origin.x + origin.w - w : origin.x;
  } else {
    x = origin.x + origin.w / 2 - w / 2;
  }
  if (vertical) {
    y = handle.includes('n') ? origin.y + origin.h - h : origin.y;
  } else {
    y = origin.y + origin.h / 2 - h / 2;
  }

  return {
    x: clamp(x, 0, 1 - w),
    y: clamp(y, 0, 1 - h),
    w,
    h,
  };
}

export default function CropDialog({ layer, onApply, onCancel }) {
  const initialNaturalW = Math.max(1, layer.naturalW || 1);
  const initialNaturalH = Math.max(1, layer.naturalH || 1);

  const [source, setSource] = useState({
    src: layer.src,
    naturalW: initialNaturalW,
    naturalH: initialNaturalH,
  });
  const [crop, setCrop] = useState(() => initialCrop(layer.crop));
  const [ratio, setRatio] = useState('free');
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState(null);
  const boxRef = useRef(null);
  const dialogRef = useRef(null);
  const dragRef = useRef(null);

  const naturalW = source.naturalW;
  const naturalH = source.naturalH;
  const aspect = naturalW / naturalH;

  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  const pointFromEvent = (event) => {
    const rect = boxRef.current.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    };
  };

  const beginDrag = (event, mode, handle = '') => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    dragRef.current = {
      mode,
      handle,
      start: pointFromEvent(event),
      origin: crop,
    };
    try {
      boxRef.current.setPointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;

    if (drag.mode === 'move') {
      setCrop({
        ...drag.origin,
        x: clamp(drag.origin.x + dx, 0, 1 - drag.origin.w),
        y: clamp(drag.origin.y + dy, 0, 1 - drag.origin.h),
      });
      return;
    }

    if (ratio === 'free') {
      setCrop(resizeFree(drag.origin, drag.handle, dx, dy));
    } else {
      const normalizedRatio = (ratio * naturalH) / naturalW;
      setCrop(resizeRatio(drag.origin, drag.handle, dx, dy, normalizedRatio));
    }
  };

  const endDrag = (event) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      if (boxRef.current?.hasPointerCapture(event.pointerId)) {
        boxRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* noop */
    }
  };

  const rotate = async (direction) => {
    if (rotating) return;
    setRotating(true);
    setError(null);
    try {
      const result = await rotateImageData(source.src, direction);
      setSource({ src: result.src, naturalW: result.w, naturalH: result.h });
      setCrop({ ...FULL_CROP });
      setRatio('free');
    } catch {
      setError('Could not rotate this image');
    } finally {
      setRotating(false);
    }
  };

  const apply = () => {
    onApply({
      crop,
      src: source.src,
      naturalW: source.naturalW,
      naturalH: source.naturalH,
    });
  };

  const chooseRatio = (value) => {
    setRatio(value);
    if (value === 'free') return;

    const normalizedRatio = (value * naturalH) / naturalW;
    let w = 1;
    let h = w / normalizedRatio;
    if (h > 1) {
      h = 1;
      w = h * normalizedRatio;
    }
    const centerX = crop.x + crop.w / 2;
    const centerY = crop.y + crop.h / 2;
    setCrop({
      x: clamp(centerX - w / 2, 0, 1 - w),
      y: clamp(centerY - h / 2, 0, 1 - h),
      w,
      h,
    });
  };

  const widthStyle = `min(720px, 64vw, calc(52vh * ${aspect}))`;

  return (
    <div
      className="crop-backdrop"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="crop-dialog" role="dialog" aria-modal="true" aria-label="Crop image" ref={dialogRef}>
        <div className="crop-head">
          <div className="crop-head-title">
            <span className="crop-head-icon">
              <Crop size={16} />
            </span>
            <div>
              <h2>Crop image</h2>
              <p>Trim the photo, lock an aspect ratio, or rotate it 90°.</p>
            </div>
          </div>
          <button type="button" className="icon-btn" title="Close" onClick={onCancel}>
            <X size={15} />
          </button>
        </div>

        <div className="crop-body">
          <div
            className="crop-image-wrap"
            ref={boxRef}
            style={{ width: widthStyle, aspectRatio: `${naturalW} / ${naturalH}` }}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img src={source.src} alt="" draggable={false} />
            <div
              className="crop-rect"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              onPointerDown={(event) => beginDrag(event, 'move')}
            >
              <span className="crop-grid-line v" style={{ left: '33.333%' }} />
              <span className="crop-grid-line v" style={{ left: '66.666%' }} />
              <span className="crop-grid-line h" style={{ top: '33.333%' }} />
              <span className="crop-grid-line h" style={{ top: '66.666%' }} />
              {HANDLES.map((handle) => (
                <span
                  key={handle.id}
                  className={`crop-handle crop-handle-${handle.id}`}
                  style={{ cursor: handle.cursor }}
                  onPointerDown={(event) => beginDrag(event, 'resize', handle.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="crop-foot">
          <div className="crop-tools">
            <div className="crop-ratios" role="group" aria-label="Crop aspect ratio">
              {CROP_RATIOS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  className={ratio === option.value ? 'active' : ''}
                  onClick={() => chooseRatio(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="crop-rotate" role="group" aria-label="Rotate image">
              <button
                type="button"
                className="icon-btn"
                title="Rotate 90° left"
                disabled={rotating}
                onClick={() => rotate(-1)}
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Rotate 90° right"
                disabled={rotating}
                onClick={() => rotate(1)}
              >
                <RotateCw size={14} />
              </button>
            </div>
            <span className="crop-size">
              {Math.round(crop.w * naturalW)} × {Math.round(crop.h * naturalH)} px
            </span>
          </div>
          {error ? <span className="crop-error">{error}</span> : null}
          <div className="crop-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={apply}
            >
              <Check size={15} /> Apply crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
