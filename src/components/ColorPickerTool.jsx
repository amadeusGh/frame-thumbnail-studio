import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

/**
 * Full-screen eyedropper overlay.
 * - anchorRef: live canvas element used to translate screen coords into canvas coords
 * - snapshotRef: offscreen 1280x720 canvas holding the rendered artwork (pixels source)
 */
export default function ColorPickerTool({ isOpen, onClose, onPickColor, anchorRef, snapshotRef }) {
  const magnifyCanvasRef = useRef(null);
  const [pickedColor, setPickedColor] = useState(null);
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [size, setSize] = useState(120);
  const posRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      setPickedColor(null);
      posRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const sample = (canvas, x, y) => {
    if (!canvas || x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return null;
    try {
      const d = canvas.getContext('2d').getImageData(x, y, 1, 1).data;
      return `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    } catch {
      return null;
    }
  };

  const resolvePoint = (event) => {
    const anchor = anchorRef?.current;
    const canvas = snapshotRef?.current;
    if (!anchor || !canvas) return null;
    const rect = anchor.getBoundingClientRect();
    const relX = event.clientX - rect.left;
    const relY = event.clientY - rect.top;
    if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) return null;
    const x = Math.round((relX / rect.width) * canvas.width);
    const y = Math.round((relY / rect.height) * canvas.height);
    return { x, y, clientX: event.clientX, clientY: event.clientY };
  };

  const drawMagnifier = (clientX, clientY, canvasX, canvasY) => {
    const canvas = snapshotRef?.current;
    const target = magnifyCanvasRef.current;
    if (!canvas || !target) return;
    const ctx = target.getContext('2d');
    const crop = Math.max(3, Math.round(size / 16));
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    try {
      ctx.drawImage(canvas, canvasX - crop, canvasY - crop, crop * 2, crop * 2, 0, 0, size, size);
    } catch {
      return;
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    const c = size / 2;
    ctx.beginPath();
    ctx.moveTo(c - 7, c);
    ctx.lineTo(c + 7, c);
    ctx.moveTo(c, c - 7);
    ctx.lineTo(c, c + 7);
    ctx.stroke();
    ctx.strokeStyle = '#d7ff3e';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    void clientX;
    void clientY;
  };

  const handleMove = (event) => {
    const point = resolvePoint(event);
    if (!point) {
      setVisible(false);
      setPickedColor(null);
      posRef.current = null;
      return;
    }
    const hex = sample(snapshotRef?.current, point.x, point.y);
    setPickedColor(hex);
    setPos({ x: point.clientX, y: point.clientY });
    setVisible(true);
    posRef.current = point;
    drawMagnifier(point.clientX, point.clientY, point.x, point.y);
  };

  const handlePick = (event) => {
    const point = resolvePoint(event) || posRef.current;
    if (!point) return;
    const hex = sample(snapshotRef?.current, point.x, point.y);
    if (hex) onPickColor(hex);
    onClose();
  };

  const handleWheel = (event) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      setSize((s) => Math.max(70, Math.min(200, s - event.deltaY * 0.4)));
    }
  };

  if (!isOpen) return null;

  const nearRight = pos.x > window.innerWidth - size - 40;
  const nearBottom = pos.y > window.innerHeight - size - 80;

  return (
    <>
      <div
        className="eyedropper-overlay"
        onPointerMove={handleMove}
        onPointerDown={(event) => {
          event.stopPropagation();
          handleMove(event);
        }}
        onPointerLeave={() => {
          setVisible(false);
          setPickedColor(null);
        }}
        onPointerUp={handlePick}
        onWheel={handleWheel}
      />

      {visible ? (
        <div
          className="eyedropper-magnifier"
          style={{
            width: size,
            height: size,
            left: nearRight ? pos.x - size - 18 : pos.x + 20,
            top: nearBottom ? pos.y - size - 10 : pos.y + 20,
          }}
        >
          <canvas ref={magnifyCanvasRef} width={size} height={size} />
        </div>
      ) : null}

      <div className="eyedropper-hud">
        <span className="eyedropper-hud-title">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 22l1-1h3l9-9" />
            <path d="M3 21v-3l9-9" />
            <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4-.4a2.1 2.1 0 1 1 3 3l-3.8 3.6a2.1 2.1 0 1 1-3-3l.4-.4Z" />
          </svg>
          Eyedropper
        </span>

        {pickedColor ? (
          <>
            <span className="eyedropper-hud-sep" />
            <span className="eyedropper-swatch" style={{ background: pickedColor }} />
            <span className="eyedropper-hex">{pickedColor.toUpperCase()}</span>
          </>
        ) : null}

        <span className="eyedropper-hud-sep" />
        <span className="eyedropper-hud-hint">Click to pick · Esc cancel · Ctrl+Wheel zoom</span>

        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
          <X size={12} /> Cancel
        </button>
      </div>
    </>
  );
}
