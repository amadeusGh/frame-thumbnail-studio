import { useEffect, useRef, useState } from 'react';
import {
  Grid3x3,
  ImagePlus,
  LayoutGrid,
  Lock,
  Scan,
  Square,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CANVAS_H,
  CANVAS_W,
  backgroundCss,
  fitTextFontSize,
  imageFilterCss,
  imagePlacement,
  layerBounds,
  selectionBounds,
  textShadowCss,
  withAlpha,
} from '../lib/editor';

const HANDLES = [
  { id: 'nw', hx: -1, hy: -1, cursor: 'nwse-resize' },
  { id: 'n', hx: 0, hy: -1, cursor: 'ns-resize' },
  { id: 'ne', hx: 1, hy: -1, cursor: 'nesw-resize' },
  { id: 'e', hx: 1, hy: 0, cursor: 'ew-resize' },
  { id: 'se', hx: 1, hy: 1, cursor: 'nwse-resize' },
  { id: 's', hx: 0, hy: 1, cursor: 'ns-resize' },
  { id: 'sw', hx: -1, hy: 1, cursor: 'nesw-resize' },
  { id: 'w', hx: -1, hy: 0, cursor: 'ew-resize' },
];

const MIN_W = 24;
const MIN_H = 24;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;

function snapTargets(layers, originId) {
  const targetsX = [0, CANVAS_W / 3, CANVAS_W / 2, (CANVAS_W * 2) / 3, CANVAS_W];
  const targetsY = [0, CANVAS_H / 3, CANVAS_H / 2, (CANVAS_H * 2) / 3, CANVAS_H];
  for (const layer of layers) {
    if (layer.id === originId || layer.hidden) continue;
    targetsX.push(layer.x, layer.x + layer.w / 2, layer.x + layer.w);
    targetsY.push(layer.y, layer.y + layer.h / 2, layer.y + layer.h);
  }
  return { targetsX, targetsY };
}

function snapMove(x, y, origin, layers, threshold) {
  const { targetsX, targetsY } = snapTargets(layers, origin.id);
  const ownX = [x, x + origin.w / 2, x + origin.w];
  const ownY = [y, y + origin.h / 2, y + origin.h];
  let bestX = null;
  let bestY = null;

  for (const own of ownX) {
    for (const target of targetsX) {
      const delta = target - own;
      if (Math.abs(delta) <= threshold && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) {
        bestX = { delta, target };
      }
    }
  }
  for (const own of ownY) {
    for (const target of targetsY) {
      const delta = target - own;
      if (Math.abs(delta) <= threshold && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) {
        bestY = { delta, target };
      }
    }
  }

  return {
    x: x + (bestX?.delta || 0),
    y: y + (bestY?.delta || 0),
    guides: [
      bestX ? { axis: 'x', pos: bestX.target } : null,
      bestY ? { axis: 'y', pos: bestY.target } : null,
    ].filter(Boolean),
  };
}

function snapResize(rect, handle, origin, layers, threshold) {
  const { targetsX, targetsY } = snapTargets(layers, origin.id);
  let { x, y, w, h } = rect;
  const guides = [];

  const nearest = (value, targets) => {
    let best = null;
    for (const target of targets) {
      const delta = target - value;
      if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) {
        best = { delta, target };
      }
    }
    return best;
  };

  if (handle.hx === 1) {
    const hit = nearest(x + w, targetsX);
    if (hit) {
      w = Math.max(MIN_W, w + hit.delta);
      guides.push({ axis: 'x', pos: hit.target });
    }
  } else if (handle.hx === -1) {
    const hit = nearest(x, targetsX);
    if (hit) {
      x += hit.delta;
      w = Math.max(MIN_W, w - hit.delta);
      guides.push({ axis: 'x', pos: hit.target });
    }
  }

  if (handle.hy === 1) {
    const hit = nearest(y + h, targetsY);
    if (hit) {
      h = Math.max(MIN_H, h + hit.delta);
      guides.push({ axis: 'y', pos: hit.target });
    }
  } else if (handle.hy === -1) {
    const hit = nearest(y, targetsY);
    if (hit) {
      y += hit.delta;
      h = Math.max(MIN_H, h - hit.delta);
      guides.push({ axis: 'y', pos: hit.target });
    }
  }

  return { x, y, w, h, guides };
}

function resizeRect(interaction, point, preserveAspect = false) {
  const { origin, handle } = interaction;
  const rad = (origin.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - interaction.start.x;
  const dy = point.y - interaction.start.y;
  const localX = dx * cos + dy * sin;
  const localY = -dx * sin + dy * cos;

  const minW = origin.type === 'text' ? 100 : MIN_W;
  const minH = origin.type === 'text' ? 40 : MIN_H;
  let width = origin.w;
  let height = origin.h;
  if (handle.hx !== 0) width = Math.max(minW, origin.w + handle.hx * localX);
  if (handle.hy !== 0) height = Math.max(minH, origin.h + handle.hy * localY);

  if (preserveAspect && handle.hx !== 0 && handle.hy !== 0 && origin.w > 0 && origin.h > 0) {
    const scale = Math.max(width / origin.w, height / origin.h);
    width = Math.max(minW, origin.w * scale);
    height = Math.max(minH, origin.h * scale);
  }

  const centerX = origin.x + origin.w / 2;
  const centerY = origin.y + origin.h / 2;
  const anchorLocalX = (-handle.hx * origin.w) / 2;
  const anchorLocalY = (-handle.hy * origin.h) / 2;
  const anchorX = centerX + anchorLocalX * cos - anchorLocalY * sin;
  const anchorY = centerY + anchorLocalX * sin + anchorLocalY * cos;

  const offsetX = (-handle.hx * width) / 2;
  const offsetY = (-handle.hy * height) / 2;
  const newCenterX = anchorX - (offsetX * cos - offsetY * sin);
  const newCenterY = anchorY - (offsetX * sin + offsetY * cos);

  return {
    x: newCenterX - width / 2,
    y: newCenterY - height / 2,
    w: width,
    h: height,
  };
}

export default function CanvasStage({
  doc,
  selectedIds,
  preview,
  previewMode,
  hydrating,
  zoom,
  setZoom,
  onPreviewModeChange,
  onSelect,
  onSelectMany,
  onUpdateLayer,
  onDuplicateLayers,
  onAddBackground,
  onAddText,
  onDropFiles,
  canvasClipRef,
}) {
  const scrollRef = useRef(null);
  const canvasRef = useRef(null);
  const layersRef = useRef(doc.layers);
  const interactionRef = useRef(null);
  const marqueeRef = useRef(null);
  const lastTapRef = useRef({ id: null, time: 0, x: 0, y: 0 });
  layersRef.current = doc.layers;

  const [fitScale, setFitScale] = useState(0.55);
  const [interaction, setInteraction] = useState(null);
  const [guides, setGuides] = useState([]);
  const [marquee, setMarquee] = useState(null);
  const [, setDragDepth] = useState(0);
  const [dropActive, setDropActive] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState('');
  const [overlays, setOverlays] = useState({ grid: false, thirds: false, safe: false });

  const selectedLayers = doc.layers.filter((layer) => selectedIds.includes(layer.id));
  const selectedLayer = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const multiBounds = selectedLayers.length > 1 ? selectionBounds(selectedLayers) : null;
  const displayScale = fitScale * zoom;
  const framesCount = doc.layers.length;

  const clampZoom = (value) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    const measure = () => {
      const width = element.clientWidth - 88;
      const height = element.clientHeight - 122;
      const scale = Math.max(0.12, Math.min(width / CANVAS_W, height / CANVAS_H, 1));
      if (Number.isFinite(scale)) setFitScale(scale);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const stop = (event) => {
      if (Array.from(event.dataTransfer?.types || []).includes('Files')) {
        event.preventDefault();
      }
    };
    window.addEventListener('dragover', stop);
    window.addEventListener('drop', stop);
    return () => {
      window.removeEventListener('dragover', stop);
      window.removeEventListener('drop', stop);
    };
  }, []);

  // Trackpad pinch arrives as ctrl+wheel; touch pinch is handled below.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    const onWheel = (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0025);
      setZoom((value) => clampZoom(value * factor));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [setZoom]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    let pinchDistance = null;
    const distance = (touches) => {
      const [a, b] = touches;
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    const onTouchStart = (event) => {
      if (event.touches.length === 2) pinchDistance = distance(event.touches);
    };
    const onTouchMove = (event) => {
      if (event.touches.length !== 2) {
        pinchDistance = null;
        return;
      }
      event.preventDefault();
      const next = distance(event.touches);
      if (pinchDistance && next > 0) {
        const ratio = next / pinchDistance;
        setZoom((value) => clampZoom(value * ratio));
      }
      pinchDistance = next;
    };
    const onTouchEnd = () => {
      pinchDistance = null;
    };
    element.addEventListener('touchstart', onTouchStart, { passive: true });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      element.removeEventListener('touchstart', onTouchStart);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
    };
  }, [setZoom]);

  const pointFromEvent = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const movableOrigins = (ids) =>
    ids
      .map((id) => layersRef.current.find((item) => item.id === id))
      .filter((item) => item && !item.locked && !item.hidden);

  const effectiveIdsFor = (layer) => {
    if (selectedIds.includes(layer.id)) return selectedIds;
    if (!layer.groupId) return [layer.id];
    return layersRef.current
      .filter((item) => item.groupId === layer.groupId)
      .map((item) => item.id);
  };

  const activate = (event, layer, mode, handle = null, cursor = 'grabbing') => {
    if (event.button !== 0 || preview) return;
    if (editingId) {
      // Pointer capture prevents the textarea from blurring on its own, so end
      // inline editing explicitly when interacting with another layer.
      if (editingId === layer.id) return;
      finishInlineEdit();
    }
    event.stopPropagation();
    const modifier = event.shiftKey || event.metaKey || event.ctrlKey;
    if (modifier && mode === 'move') {
      onSelect(layer.id, { toggle: true });
      return;
    }

    // Pointer events are captured for dragging, so the browser never fires a
    // native dblclick here. Detect the second tap manually for inline editing.
    if (mode === 'move' && layer.type === 'text') {
      const point = pointFromEvent(event);
      const now = performance.now();
      const last = lastTapRef.current;
      const isDouble =
        last.id === layer.id &&
        now - last.time < 420 &&
        Math.hypot(point.x - last.x, point.y - last.y) < 16;
      if (isDouble) {
        lastTapRef.current = { id: null, time: 0, x: 0, y: 0 };
        if (!layer.locked) {
          event.preventDefault();
          if (!selectedIds.includes(layer.id)) onSelect(layer.id);
          setEditingId(layer.id);
          setEditDraft(layer.text || '');
        }
        return;
      }
      lastTapRef.current = { id: layer.id, time: now, x: point.x, y: point.y };
    }

    if (!selectedIds.includes(layer.id)) onSelect(layer.id);
    if (layer.locked) {
      setGuides([]);
      event.preventDefault();
      return;
    }

    const effectiveIds = effectiveIdsFor(layer);
    let snapshots = movableOrigins(effectiveIds);
    if (!snapshots.length) return;

    let primaryId = layer.id;

    // Alt-drag duplicates the selection in place, then moves the copies.
    if (event.altKey && mode === 'move') {
      const copies = onDuplicateLayers?.(effectiveIds, { offset: 0 }) || [];
      if (copies.length) {
        snapshots = copies.filter((item) => !item.locked && !item.hidden);
        primaryId = copies[0].id;
        onSelectMany(
          copies.map((item) => item.id),
          false,
        );
      }
    }

    const originSnapshot = snapshots.find((item) => item.id === primaryId) || snapshots[0];
    const origin = { ...originSnapshot };
    const point = pointFromEvent(event);
    const centerX = origin.x + origin.w / 2;
    const centerY = origin.y + origin.h / 2;
    const pointerAngle = (Math.atan2(point.y - centerY, point.x - centerX) * 180) / Math.PI;
    interactionRef.current = {
      mode,
      layerId: primaryId,
      pointerId: event.pointerId,
      start: point,
      origin,
      origins: snapshots.map((item) => ({ ...item })),
      handle,
      rotationOffset: origin.rotation - (pointerAngle + 90),
    };
    setInteraction({ mode, cursor });
    setGuides([]);
    try {
      canvasRef.current.setPointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
    event.preventDefault();
  };

  const activateMulti = (event, mode, handle = null, cursor = 'grabbing') => {
    if (event.button !== 0 || preview || !multiBounds || editingId) return;
    event.stopPropagation();
    const snapshots = selectedLayers.filter((layer) => !layer.locked && !layer.hidden);
    if (!snapshots.length) return;
    const origin = {
      id: '__multi__',
      type: 'group',
      x: multiBounds.x,
      y: multiBounds.y,
      w: multiBounds.w,
      h: multiBounds.h,
      rotation: 0,
    };
    const point = pointFromEvent(event);
    const centerX = origin.x + origin.w / 2;
    const centerY = origin.y + origin.h / 2;
    const pointerAngle = (Math.atan2(point.y - centerY, point.x - centerX) * 180) / Math.PI;
    interactionRef.current = {
      mode,
      layerId: null,
      pointerId: event.pointerId,
      start: point,
      origin,
      bounds: { ...origin },
      origins: snapshots.map((item) => ({ ...item })),
      handle,
      rotationOffset: -(pointerAngle + 90),
    };
    setInteraction({ mode, cursor });
    setGuides([]);
    try {
      canvasRef.current.setPointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
    event.preventDefault();
  };

  const startMarquee = (event) => {
    if (event.button !== 0 || preview || event.target !== event.currentTarget) return;
    if (editingId) finishInlineEdit();
    const point = pointFromEvent(event);
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    interactionRef.current = {
      mode: 'marquee',
      pointerId: event.pointerId,
      start: point,
      additive,
    };
    const rect = { x: point.x, y: point.y, w: 0, h: 0 };
    marqueeRef.current = rect;
    setMarquee(rect);
    setInteraction({ mode: 'marquee', cursor: 'crosshair' });
    try {
      canvasRef.current.setPointerCapture(event.pointerId);
    } catch {
      /* noop */
    }
    event.preventDefault();
  };

  const handlePointerMove = (event) => {
    const active = interactionRef.current;
    if (!active || event.pointerId !== active.pointerId) return;
    event.preventDefault();
    const point = pointFromEvent(event);

    if (active.mode === 'marquee') {
      const rect = {
        x: Math.min(active.start.x, point.x),
        y: Math.min(active.start.y, point.y),
        w: Math.abs(point.x - active.start.x),
        h: Math.abs(point.y - active.start.y),
      };
      marqueeRef.current = rect;
      setMarquee(rect);
      return;
    }

    if (active.mode === 'move') {
      const rawX = active.origin.x + (point.x - active.start.x);
      const rawY = active.origin.y + (point.y - active.start.y);
      const others = layersRef.current.filter(
        (item) => !active.origins.some((origin) => origin.id === item.id),
      );
      const snapped = snapMove(rawX, rawY, active.origin, others, 7 / Math.max(displayScale, 0.05));
      const dx = snapped.x - active.origin.x;
      const dy = snapped.y - active.origin.y;
      setGuides(snapped.guides);
      active.origins.forEach((origin) => {
        onUpdateLayer(origin.id, { x: origin.x + dx, y: origin.y + dy });
      });
      return;
    }

    if (active.mode === 'resize') {
      const rect = resizeRect(active, point, event.shiftKey);
      const others = layersRef.current.filter(
        (item) => !active.origins.some((origin) => origin.id === item.id),
      );
      const snapped = snapResize(
        rect,
        active.handle,
        active.origin,
        others,
        12 / Math.max(displayScale, 0.05),
      );
      setGuides(snapped.guides);
      onUpdateLayer(active.layerId, {
        x: snapped.x,
        y: snapped.y,
        w: snapped.w,
        h: snapped.h,
      });
      return;
    }

    if (active.mode === 'resize-multi') {
      const rect = resizeRect(active, point, event.shiftKey);
      const others = layersRef.current.filter(
        (item) => !active.origins.some((origin) => origin.id === item.id),
      );
      const snapped = snapResize(
        rect,
        active.handle,
        active.origin,
        others,
        12 / Math.max(displayScale, 0.05),
      );
      setGuides(snapped.guides);
      const base = active.bounds;
      const scaleX = base.w > 0 ? snapped.w / base.w : 1;
      const scaleY = base.h > 0 ? snapped.h / base.h : 1;
      active.origins.forEach((origin) => {
        onUpdateLayer(origin.id, {
          x: snapped.x + (origin.x - base.x) * scaleX,
          y: snapped.y + (origin.y - base.y) * scaleY,
          w: Math.max(MIN_W, origin.w * scaleX),
          h: Math.max(MIN_H, origin.h * scaleY),
        });
      });
      return;
    }

    if (active.mode === 'rotate' || active.mode === 'rotate-multi') {
      const centerX = active.origin.x + active.origin.w / 2;
      const centerY = active.origin.y + active.origin.h / 2;
      const angle = (Math.atan2(point.y - centerY, point.x - centerX) * 180) / Math.PI;
      let rotation = angle + 90 + active.rotationOffset;
      if (event.shiftKey) rotation = Math.round(rotation / 15) * 15;
      rotation = Math.round(rotation * 10) / 10;

      if (active.mode === 'rotate') {
        onUpdateLayer(active.layerId, { rotation });
        return;
      }

      const delta = rotation;
      const rad = (delta * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      active.origins.forEach((origin) => {
        const cx = origin.x + origin.w / 2;
        const cy = origin.y + origin.h / 2;
        const rx = cx - centerX;
        const ry = cy - centerY;
        const nextCx = centerX + rx * cos - ry * sin;
        const nextCy = centerY + rx * sin + ry * cos;
        onUpdateLayer(origin.id, {
          x: nextCx - origin.w / 2,
          y: nextCy - origin.h / 2,
          rotation: Math.round((origin.rotation + delta) * 10) / 10,
        });
      });
    }
  };

  const endInteraction = (event) => {
    const active = interactionRef.current;
    if (!active) return;
    if (event?.pointerId !== undefined && event.pointerId !== active.pointerId) return;

    if (active.mode === 'marquee') {
      const rect = marqueeRef.current;
      const tiny = !rect || rect.w < 3 || rect.h < 3;
      if (tiny) {
        if (!active.additive) onSelectMany([], false);
      } else {
        const hits = layersRef.current
          .filter((layer) => {
            if (layer.hidden) return false;
            const box = layerBounds(layer);
            return (
              box.x < rect.x + rect.w &&
              box.x + box.w > rect.x &&
              box.y < rect.y + rect.h &&
              box.y + box.h > rect.y
            );
          })
          .map((layer) => layer.id);
        onSelectMany(hits, active.additive);
      }
      marqueeRef.current = null;
      setMarquee(null);
    }

    interactionRef.current = null;
    setInteraction(null);
    setGuides([]);
    try {
      if (event && canvasRef.current?.hasPointerCapture(event.pointerId)) {
        canvasRef.current.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* noop */
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragDepth(0);
    setDropActive(false);
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) onDropFiles(files);
  };

  const startInlineEdit = (event, layer) => {
    if (layer.locked || preview) return;
    event.stopPropagation();
    if (!selectedIds.includes(layer.id)) onSelect(layer.id);
    setEditingId(layer.id);
    setEditDraft(layer.text || '');
  };

  const finishInlineEdit = () => {
    if (!editingId) return;
    const layer = layersRef.current.find((item) => item.id === editingId);
    if (layer && layer.autoFit) {
      onUpdateLayer(layer.id, {
        text: editDraft,
        fontSize: fitTextFontSize({ ...layer, text: editDraft }),
      });
    }
    setEditingId(null);
  };

  const renderLayer = (layer) => {
    if (layer.hidden) return null;
    const style = {
      left: layer.x,
      top: layer.y,
      width: layer.w,
      height: layer.h,
      transform: `rotate(${layer.rotation}deg)`,
      opacity: layer.opacity,
    };

    if (layer.type === 'text') {
      const justify =
        layer.align === 'left' ? 'flex-start' : layer.align === 'right' ? 'flex-end' : 'center';
      const textPadding = layer.bgEnabled
        ? Math.max(0, Math.min(layer.bgPadding, layer.w / 2 - 1, layer.h / 2 - 1))
        : 0;
      const vertical =
        layer.verticalAlign === 'top'
          ? 'flex-start'
          : layer.verticalAlign === 'bottom'
            ? 'flex-end'
            : 'center';
      const isEditing = editingId === layer.id;
      return (
        <div
          key={layer.id}
          className={`canvas-layer text-layer ${selectedIds.includes(layer.id) ? 'is-selected' : ''} ${
            layer.locked ? 'is-locked' : ''
          } ${isEditing ? 'is-editing' : ''}`}
          style={{ ...style, justifyContent: justify, alignItems: vertical }}
          onPointerDown={(event) => activate(event, layer, 'move')}
          onDoubleClick={(event) => startInlineEdit(event, layer)}
        >
          {isEditing ? (
            <textarea
              className="canvas-text-editor"
              value={editDraft}
              autoFocus
              onChange={(event) => {
                setEditDraft(event.target.value);
                onUpdateLayer(layer.id, { text: event.target.value });
              }}
              onBlur={() => finishInlineEdit()}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === 'Escape') {
                  event.preventDefault();
                  finishInlineEdit();
                }
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  finishInlineEdit();
                }
              }}
              onPointerDown={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
              style={{
                fontFamily: `"${layer.fontFamily}", sans-serif`,
                fontSize: layer.fontSize,
                fontWeight: layer.fontWeight,
                fontStyle: layer.italic ? 'italic' : 'normal',
                lineHeight: layer.lineHeight,
                letterSpacing: `${layer.letterSpacing}px`,
                color: layer.color,
                textAlign: layer.align,
                textTransform: layer.uppercase ? 'uppercase' : 'none',
                background: 'transparent',
                padding: layer.bgEnabled ? `${textPadding}px` : 0,
                WebkitTextStroke: layer.strokeEnabled
                  ? `${layer.strokeWidth}px ${layer.strokeColor}`
                  : undefined,
              }}
            />
          ) : (
            <div
              className="text-inner"
              style={{
                fontFamily: `"${layer.fontFamily}", sans-serif`,
                fontSize: layer.fontSize,
                fontWeight: layer.fontWeight,
                fontStyle: layer.italic ? 'italic' : 'normal',
                lineHeight: layer.lineHeight,
                letterSpacing: `${layer.letterSpacing}px`,
                color: layer.color,
                textAlign: layer.align,
                textTransform: layer.uppercase ? 'uppercase' : 'none',
                background: layer.bgEnabled
                  ? withAlpha(layer.bgColor, layer.bgOpacity)
                  : 'transparent',
                padding: layer.bgEnabled ? `${textPadding}px` : 0,
                borderRadius: layer.bgEnabled ? `${layer.bgRadius}px` : 0,
                WebkitTextStroke: layer.strokeEnabled
                  ? `${layer.strokeWidth}px ${layer.strokeColor}`
                  : undefined,
                textShadow: textShadowCss(layer),
              }}
            >
              {layer.text || ' '}
            </div>
          )}
        </div>
      );
    }

    const placement = imagePlacement(layer);

    return (
      <div
        key={layer.id}
        className={`canvas-layer image-layer ${selectedIds.includes(layer.id) ? 'is-selected' : ''} ${
          layer.locked ? 'is-locked' : ''
        }`}
        style={{ ...style, borderRadius: layer.radius }}
        onPointerDown={(event) => activate(event, layer, 'move')}
      >
        <div
          className="image-crop"
          style={{ transform: `scale(${layer.flipH ? -1 : 1}, ${layer.flipV ? -1 : 1})` }}
        >
          <img
            src={layer.src}
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              left: placement.left,
              top: placement.top,
              width: placement.width,
              height: placement.height,
              maxWidth: 'none',
              maxHeight: 'none',
              filter: imageFilterCss(layer),
            }}
          />
        </div>
        {layer.overlayOpacity > 0 ? (
          <span
            className="image-overlay"
            style={{ background: withAlpha(layer.overlayColor, layer.overlayOpacity) }}
          />
        ) : null}
      </div>
    );
  };

  const overlayActive = overlays.grid || overlays.thirds || overlays.safe;

  return (
    <section
      className="stage-area"
      onDragEnter={(event) => {
        if (!Array.from(event.dataTransfer?.types || []).includes('Files')) return;
        event.preventDefault();
        setDragDepth((depth) => depth + 1);
        setDropActive(true);
      }}
      onDragOver={(event) => {
        if (!Array.from(event.dataTransfer?.types || []).includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={() => {
        setDragDepth((depth) => {
          const next = Math.max(0, depth - 1);
          if (next === 0) setDropActive(false);
          return next;
        });
      }}
      onDrop={handleDrop}
    >
      <div className="stage-scroll" ref={scrollRef}>
        <div className="stage-frame-wrap">
          <div
            className="stage-frame"
            style={{ width: CANVAS_W * displayScale, height: CANVAS_H * displayScale }}
          >
            <div
              className={`canvas ${interaction ? 'is-interacting' : ''}`}
              ref={canvasRef}
              data-mode={interaction?.mode || ''}
              style={{
                width: CANVAS_W,
                height: CANVAS_H,
                transform: `scale(${displayScale})`,
                cursor: interaction?.cursor,
                '--inv-scale': 1 / displayScale,
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={endInteraction}
              onPointerCancel={endInteraction}
            >
              <div
                ref={canvasClipRef}
                className="canvas-clip"
                style={{
                  background: backgroundCss(doc.background),
                  cursor: interaction?.mode === 'marquee' ? 'crosshair' : undefined,
                }}
                onPointerDown={startMarquee}
              >
                {doc.layers.map(renderLayer)}
              </div>

              {overlayActive ? (
                <div className="canvas-overlays" aria-hidden="true">
                  {overlays.grid ? <div className="overlay-grid" /> : null}
                  {overlays.thirds ? (
                    <div className="overlay-thirds">
                      <span className="thirds-v" style={{ left: '33.333%' }} />
                      <span className="thirds-v" style={{ left: '66.666%' }} />
                      <span className="thirds-h" style={{ top: '33.333%' }} />
                      <span className="thirds-h" style={{ top: '66.666%' }} />
                    </div>
                  ) : null}
                  {overlays.safe ? <div className="overlay-safe" /> : null}
                </div>
              ) : null}

              {preview ? (
                <div className={`yt-preview ${previewMode}`}>
                  {previewMode === 'mobile' ? (
                    <div className="yt-mobile-mask">
                      <div className="yt-mobile-window">
                        <span className="yt-mobile-label">1:1 feed crop</span>
                      </div>
                    </div>
                  ) : null}
                  <div className="yt-bottom">
                    <span className="yt-avatar">f</span>
                    <span className="yt-text">
                      <strong>Your video title goes here</strong>
                      <small>Your channel · 128K views · 2 days ago</small>
                    </span>
                    <span className="yt-duration">12:34</span>
                  </div>
                  <span className="yt-preview-chip">YouTube preview</span>
                </div>
              ) : null}

              {!preview &&
                guides.map((guide, index) =>
                  guide.axis === 'x' ? (
                    <div
                      key={`x-${index}`}
                      className="snap-guide vertical"
                      style={{ left: guide.pos }}
                    />
                  ) : (
                    <div
                      key={`y-${index}`}
                      className="snap-guide horizontal"
                      style={{ top: guide.pos }}
                    />
                  ),
                )}

              {selectedLayer && !selectedLayer.hidden && !preview && !editingId ? (
                <div
                  className={`selection ${selectedLayer.locked ? 'is-locked' : ''}`}
                  style={{
                    left: selectedLayer.x,
                    top: selectedLayer.y,
                    width: selectedLayer.w,
                    height: selectedLayer.h,
                    transform: `rotate(${selectedLayer.rotation}deg)`,
                  }}
                >
                  <div className="selection-border" />
                  {selectedLayer.locked ? (
                    <span className="selection-locked">
                      <Lock size={10} /> Locked
                    </span>
                  ) : (
                    <>
                      <div className="rotate-stem" />
                      <button
                        type="button"
                        className="rotate-handle"
                        title="Rotate · Shift = 15° steps"
                        aria-label="Rotate layer"
                        onPointerDown={(event) =>
                          activate(event, selectedLayer, 'rotate', null, 'grabbing')
                        }
                      />
                      {HANDLES.map((handle) => (
                        <button
                          key={handle.id}
                          type="button"
                          className={`resize-handle handle-${handle.id}`}
                          style={{ cursor: handle.cursor }}
                          aria-label={`Resize: ${handle.id}`}
                          onPointerDown={(event) =>
                            activate(event, selectedLayer, 'resize', handle, handle.cursor)
                          }
                        />
                      ))}
                    </>
                  )}
                </div>
              ) : null}

              {multiBounds && !preview ? (
                <>
                  <div
                    className="selection multi"
                    style={{
                      left: multiBounds.x,
                      top: multiBounds.y,
                      width: multiBounds.w,
                      height: multiBounds.h,
                    }}
                  >
                    <div className="selection-border" />
                    <span className="selection-count">{selectedLayers.length} selected</span>
                    {selectedLayers.some((layer) => !layer.locked) ? (
                      <>
                        <div className="rotate-stem" />
                        <button
                          type="button"
                          className="rotate-handle"
                          title="Rotate selection · Shift = 15° steps"
                          aria-label="Rotate selection"
                          onPointerDown={(event) =>
                            activateMulti(event, 'rotate-multi', null, 'grabbing')
                          }
                        />
                        {HANDLES.map((handle) => (
                          <button
                            key={handle.id}
                            type="button"
                            className={`resize-handle handle-${handle.id}`}
                            style={{ cursor: handle.cursor }}
                            aria-label={`Resize selection: ${handle.id}`}
                            onPointerDown={(event) =>
                              activateMulti(event, 'resize-multi', handle, handle.cursor)
                            }
                          />
                        ))}
                      </>
                    ) : null}
                  </div>
                  {selectedLayers.map((layer) => {
                    const box = layerBounds(layer);
                    return (
                      <div
                        key={`outline-${layer.id}`}
                        className={`selected-outline ${layer.locked ? 'is-locked' : ''}`}
                        style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
                      />
                    );
                  })}
                </>
              ) : null}

              {marquee ? (
                <div
                  className="marquee"
                  style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {framesCount === 0 && !hydrating ? (
        <div className="empty-state">
          <div className="empty-card">
            <span className="empty-kicker">16:9 · 1280 × 720</span>
            <h2>Build a thumbnail in minutes</h2>
            <p>Add a background, a bold headline and a couple of accents.</p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={onAddBackground}>
                <ImagePlus size={15} /> Upload background
              </button>
              <button type="button" className="btn btn-secondary" onClick={onAddText}>
                <Type size={15} /> Add text
              </button>
            </div>
            <span className="empty-hint">…or drop an image right onto the canvas</span>
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="preview-pill">
          <span className="preview-pill-label">Preview</span>
          <button
            type="button"
            className={previewMode === 'desktop' ? 'active' : ''}
            onClick={() => onPreviewModeChange('desktop')}
          >
            Desktop
          </button>
          <button
            type="button"
            className={previewMode === 'mobile' ? 'active' : ''}
            onClick={() => onPreviewModeChange('mobile')}
          >
            Mobile 1:1
          </button>
          <span className="preview-pill-note">Not exported</span>
        </div>
      ) : null}

      <div className="overlay-pill">
        <span className="overlay-pill-label">Overlays</span>
        <button
          type="button"
          className={overlays.grid ? 'active' : ''}
          title="Toggle grid"
          aria-pressed={overlays.grid}
          onClick={() => setOverlays((value) => ({ ...value, grid: !value.grid }))}
        >
          <LayoutGrid size={14} />
        </button>
        <button
          type="button"
          className={overlays.thirds ? 'active' : ''}
          title="Toggle rule of thirds"
          aria-pressed={overlays.thirds}
          onClick={() => setOverlays((value) => ({ ...value, thirds: !value.thirds }))}
        >
          <Grid3x3 size={14} />
        </button>
        <button
          type="button"
          className={overlays.safe ? 'active' : ''}
          title="Toggle title-safe area"
          aria-pressed={overlays.safe}
          onClick={() => setOverlays((value) => ({ ...value, safe: !value.safe }))}
        >
          <Square size={13} />
        </button>
        <span className="overlay-pill-note">Not exported</span>
      </div>

      <div className="zoom-pill">
        <button
          type="button"
          className="icon-btn"
          title="Zoom out · Ctrl -"
          onClick={() => setZoom((value) => clampZoom(value / 1.2))}
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          className="zoom-value"
          title="Reset zoom · Ctrl 0"
          onClick={() => setZoom(1)}
        >
          {Math.round(displayScale * 100)}%
        </button>
        <button
          type="button"
          className="icon-btn"
          title="Zoom in · Ctrl +"
          onClick={() => setZoom((value) => clampZoom(value * 1.2))}
        >
          <ZoomIn size={15} />
        </button>
        <span className="zoom-divider" />
        <button type="button" className="icon-btn" title="Fit to window" onClick={() => setZoom(1)}>
          <Scan size={14} />
        </button>
      </div>

      {dropActive ? (
        <div className="drop-overlay">
          <div className="drop-card">
            <ImagePlus size={26} />
            <strong>Add image</strong>
            <span>Release to place it on the canvas</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
