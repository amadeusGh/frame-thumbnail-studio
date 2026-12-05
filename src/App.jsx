import { useCallback, useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar';
import LayersPanel from './components/LayersPanel';
import CanvasStage from './components/CanvasStage';
import Inspector from './components/Inspector';
import CropDialog from './components/CropDialog';
import ExportDialog from './components/ExportDialog';
import StickerLibrary from './components/StickerLibrary';
import TemplateLibrary from './components/TemplateLibrary';
import TemplateNameDialog from './components/TemplateNameDialog';
import SearchResultsPreview from './components/SearchResultsPreview';
import TextStyleDialog from './components/TextStyleDialog';
import ConfirmDialog from './components/ConfirmDialog';
import { useHistory } from './lib/useHistory';
import {
  CANVAS_H,
  CANVAS_W,
  createImageLayer,
  createTextLayer,
  generateTemplateThumb,
  initialDoc,
  layerBounds,
  pickTextStyle,
  selectionBounds,
  svgDataUrl,
  uid,
} from './lib/editor';
import { copyThumbnail, downloadThumbnail } from './lib/exportThumbnail';
import { useEyedropper } from './lib/eyedropper';
import { ensureFontsForDoc, restoreLoadedFonts } from './components/FontLoader';
import ColorPickerTool from './components/ColorPickerTool';
import {
  downloadProject,
  loadLayoutTemplates,
  loadStoredDoc,
  loadTextStyles,
  parseProject,
  saveLayoutTemplates,
  saveStoredDoc,
  saveTextStyles,
} from './lib/storage';

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function imageDimensions(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        w: image.naturalWidth || 1200,
        h: image.naturalHeight || 800,
      });
    image.onerror = () => resolve({ w: 1200, h: 800 });
    image.src = src;
  });
}

function cleanName(name) {
  const base = String(name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return base ? base.slice(0, 40) : 'Image';
}

export default function App() {
  const { doc, update, undo, redo, reset, replace, canUndo, canRedo } = useHistory(
    initialDoc()
  );
  const docRef = useRef(doc);
  docRef.current = doc;

  const [selectedId, setSelectedId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const selectedIdsRef = useRef(selectedIds);
  selectedIdsRef.current = selectedIds;
  const [focusToken, setFocusToken] = useState(0);
  const [stickerLibraryOpen, setStickerLibraryOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [toast, setToast] = useState(null);
  const [preview, setPreview] = useState(false);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [cropLayerId, setCropLayerId] = useState(null);
  const [saveState, setSaveState] = useState('loading');
  const [textStyles, setTextStyles] = useState([]);
  const [templateLibraryOpen, setTemplateLibraryOpen] = useState(false);
  const [layoutTemplates, setLayoutTemplates] = useState([]);
  const [templateNameDialog, setTemplateNameDialog] = useState(null);
  const [searchPreviewOpen, setSearchPreviewOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);

  const toastTimer = useRef(null);
  const saveTimer = useRef(null);
  const saveToken = useRef(0);
  const hydratedRef = useRef(false);
  const saveErrorNotified = useRef(false);

  const bgInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const projectInputRef = useRef(null);
  const canvasClipRef = useRef(null);
  const { isOpen: eyedropperOpen, snapshotRef, openEyedropper, closeEyedropper, captureSnapshot, handlePickColor } = useEyedropper();

  const selectedLayers = doc.layers.filter((layer) => selectedIds.includes(layer.id));
  const selectedLayer = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const cropLayer =
    doc.layers.find((layer) => layer.id === cropLayerId && layer.type === 'image') || null;

  // Keep selection valid after undo/redo or a project import removes layers.
  useEffect(() => {
    const existing = new Set(doc.layers.map((layer) => layer.id));
    setSelectedIds((ids) => {
      const next = ids.filter((id) => existing.has(id));
      return next.length === ids.length ? ids : next;
    });
  }, [doc.layers]);

  useEffect(() => {
    setSelectedId((current) => {
      if (current && doc.layers.some((layer) => layer.id === current)) return current;
      return selectedIds[selectedIds.length - 1] || null;
    });
  }, [doc.layers, selectedIds]);

  const visibleSelectedIds = selectedIds.filter((id) =>
    doc.layers.some((layer) => layer.id === id && !layer.hidden)
  );

  const clearSelection = useCallback(() => {
    setSelectedIds([]);
    setSelectedId(null);
  }, []);

  const applySelection = useCallback((next, preferredId = null) => {
    setSelectedIds(next);
    setSelectedId((current) => {
      if (preferredId && next.includes(preferredId)) return preferredId;
      if (current && next.includes(current)) return current;
      return next[next.length - 1] || null;
    });
  }, []);

  const selectLayer = useCallback(
    (id, options = {}) => {
      if (!id) {
        clearSelection();
        return;
      }
      const layer = docRef.current.layers.find((item) => item.id === id);
      const relatedIds = layer?.groupId
        ? docRef.current.layers
            .filter((item) => item.groupId === layer.groupId)
            .map((item) => item.id)
        : [id];
      const modifier = options.toggle || options.additive;

      if (!modifier) {
        applySelection(relatedIds, id);
        return;
      }

      const set = new Set(selectedIdsRef.current);
      const alreadySelected = relatedIds.every((item) => set.has(item));
      relatedIds.forEach((item) => (alreadySelected ? set.delete(item) : set.add(item)));
      const next = [...set];
      applySelection(next, next.includes(id) ? id : null);
    },
    [applySelection, clearSelection]
  );

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const openEyedropperWithCapture = useCallback(
    async (onPick) => {
      const ok = await captureSnapshot(docRef.current);
      if (!ok) {
        notify('Could not read canvas colors');
        return;
      }
      openEyedropper(onPick);
    },
    [captureSnapshot, openEyedropper, notify]
  );

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Restore the last autosaved project from this browser.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Restore Google Fonts links first so text renders correctly.
      restoreLoadedFonts();
      const stored = await loadStoredDoc();
      if (cancelled) return;
      if (stored?.doc && docRef.current.layers.length === 0) {
        replace(stored.doc);
        ensureFontsForDoc(stored.doc);
        clearSelection();
        notify('Restored your last project');
      } else if (docRef.current.layers.length > 0) {
        saveStoredDoc(docRef.current);
      }
      hydratedRef.current = true;
      setSaveState('saved');
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSelection, notify, replace]);

  // Debounced autosave. Images live in IndexedDB, so projects can be large.
  useEffect(() => {
    if (!hydratedRef.current) return undefined;
    setSaveState('saving');
    clearTimeout(saveTimer.current);
    const token = saveToken.current + 1;
    saveToken.current = token;
    saveTimer.current = setTimeout(async () => {
      const ok = await saveStoredDoc(docRef.current);
      if (token !== saveToken.current) return;
      setSaveState(ok ? 'saved' : 'error');
      if (!ok && !saveErrorNotified.current) {
        saveErrorNotified.current = true;
        notify('Autosave failed — save a project file to keep your work');
      }
    }, 1000);
    return () => clearTimeout(saveTimer.current);
  }, [doc, notify]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  useEffect(() => {
    if (cropLayerId && !doc.layers.some((layer) => layer.id === cropLayerId)) {
      setCropLayerId(null);
    }
  }, [cropLayerId, doc.layers]);

  // Load text styles on startup
  useEffect(() => {
    let cancelled = false;
    loadTextStyles().then((styles) => {
      if (!cancelled) setTextStyles(styles);
    });
    return () => { cancelled = true; };
  }, []);

  // Load layout templates on startup
  useEffect(() => {
    let cancelled = false;
    loadLayoutTemplates().then((templates) => {
      if (!cancelled) setLayoutTemplates(templates);
    });
    return () => { cancelled = true; };
  }, []);

  const commitTemplate = useCallback((template) => {
    const groupMap = new Map();
    const nextDoc = {
      background: { ...template.background },
      layers: (template.layers || []).map((layer) => {
        let groupId = null;
        if (layer.groupId) {
          if (!groupMap.has(layer.groupId)) groupMap.set(layer.groupId, uid());
          groupId = groupMap.get(layer.groupId);
        }
        return {
          ...layer,
          id: uid(),
          groupId,
          customName: layer.customName || '',
        };
      }),
    };
    // reset() keeps the previous composition in the undo stack.
    reset(nextDoc);
    ensureFontsForDoc(nextDoc);
    clearSelection();
    setCropLayerId(null);
    notify(`Template "${template.name}" applied — undo to restore the previous work`);
    setTemplateLibraryOpen(false);
  }, [clearSelection, notify, reset]);

  const applyTemplate = useCallback((template) => {
    if (docRef.current.layers.length) {
      setConfirmDialog({
        title: `Apply “${template.name}”?`,
        message: 'This replaces the current composition. You can undo afterwards, but saving a project file is safer.',
        confirmLabel: 'Apply template',
        onConfirm: () => commitTemplate(template),
      });
      return;
    }
    commitTemplate(template);
  }, [commitTemplate]);

  const saveAsTemplate = useCallback(() => {
    if (!docRef.current.layers.length) {
      notify('Nothing to save as template');
      return;
    }
    setTemplateNameDialog({ defaultName: 'My Template', onSave: handleTemplateNameSave });
  }, [notify]);

  const handleTemplateNameSave = useCallback(async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    try {
      const thumb = await generateTemplateThumb(docRef.current);

      const template = {
        id: uid(),
        name: trimmed,
        thumb,
        layers: docRef.current.layers.map((layer) => ({
          type: layer.type,
          x: layer.x,
          y: layer.y,
          w: layer.w,
          h: layer.h,
          rotation: layer.rotation,
          opacity: layer.opacity,
          hidden: layer.hidden,
          locked: layer.locked,
          groupId: layer.groupId,
          fit: layer.fit,
          radius: layer.radius,
          crop: layer.crop,
          name: layer.name,
          customName: layer.customName,
          // Text-specific
          text: layer.text,
          fontFamily: layer.fontFamily,
          fontSize: layer.fontSize,
          fontWeight: layer.fontWeight,
          italic: layer.italic,
          align: layer.align,
          color: layer.color,
          lineHeight: layer.lineHeight,
          letterSpacing: layer.letterSpacing,
          uppercase: layer.uppercase,
          bgEnabled: layer.bgEnabled,
          bgColor: layer.bgColor,
          bgOpacity: layer.bgOpacity,
          bgPadding: layer.bgPadding,
          bgRadius: layer.bgRadius,
          strokeEnabled: layer.strokeEnabled,
          strokeColor: layer.strokeColor,
          strokeWidth: layer.strokeWidth,
          shadowEnabled: layer.shadowEnabled,
          shadowColor: layer.shadowColor,
          shadowOpacity: layer.shadowOpacity,
          shadowBlur: layer.shadowBlur,
          shadowX: layer.shadowX,
          shadowY: layer.shadowY,
          // Image-specific
          src: layer.src,
          naturalW: layer.naturalW,
          naturalH: layer.naturalH,
          overlayColor: layer.overlayColor,
          overlayOpacity: layer.overlayOpacity,
          flipH: layer.flipH,
          flipV: layer.flipV,
          filters: layer.filters,
        })),
        background: { ...docRef.current.background },
      };

      const nextTemplates = [...layoutTemplates, template];
      setLayoutTemplates(nextTemplates);
      const ok = await saveLayoutTemplates(nextTemplates);
      if (!ok) {
        setLayoutTemplates(layoutTemplates);
        throw new Error('Storage is full — delete a template or save a project file');
      }
      notify(`Template "${trimmed}" saved`);
      return true;
    } catch (error) {
      console.error('Template save failed:', error);
      notify('Could not save template');
      throw error;
    }
  }, [layoutTemplates, notify]);

  const deleteTemplate = useCallback(async (id) => {
    const nextTemplates = layoutTemplates.filter((t) => t.id !== id);
    setLayoutTemplates(nextTemplates);
    const ok = await saveLayoutTemplates(nextTemplates);
    if (!ok) {
      setLayoutTemplates(layoutTemplates);
      notify('Could not delete template');
      return;
    }
    notify('Template deleted');
  }, [layoutTemplates, notify]);

  const updateLayer = useCallback(
    (id, patch) => {
      update((current) => ({
        ...current,
        layers: current.layers.map((layer) => {
          if (layer.id !== id) return layer;
          const next = typeof patch === 'function' ? patch(layer) : patch;
          if (layer.locked && ['x', 'y', 'w', 'h', 'rotation'].some((key) => key in next)) {
            return layer;
          }
          return { ...layer, ...next };
        }),
      }));
    },
    [update]
  );

  const updateLayers = useCallback(
    (ids, patch) => {
      const set = new Set(ids);
      update((current) => ({
        ...current,
        layers: current.layers.map((layer) => {
          if (!set.has(layer.id)) return layer;
          const next = typeof patch === 'function' ? patch(layer) : patch;
          if (layer.locked && ['x', 'y', 'w', 'h', 'rotation'].some((key) => key in next)) {
            return layer;
          }
          return { ...layer, ...next };
        }),
      }));
    },
    [update]
  );

  const onTextStyle = useCallback((style) => {
    if (!selectedLayer) return;
    updateLayer(selectedLayer.id, pickTextStyle(style));
  }, [selectedLayer, updateLayer]);

  const selectMany = useCallback(
    (ids, additive = false) => {
      const expanded = new Set(ids);
      for (const id of ids) {
        const layer = docRef.current.layers.find((item) => item.id === id);
        if (!layer?.groupId) continue;
        docRef.current.layers.forEach((item) => {
          if (item.groupId === layer.groupId) expanded.add(item.id);
        });
      }
      const next = additive ? [...new Set([...selectedIdsRef.current, ...expanded])] : [...expanded];
      applySelection(next);
    },
    [applySelection]
  );

  const updateBackground = useCallback(
    (patch) => {
      update((current) => ({
        ...current,
        background: { ...current.background, ...patch },
      }));
    },
    [update]
  );

  const addText = useCallback(() => {
    const count = docRef.current.layers.filter((layer) => layer.type === 'text').length;
    const offset = (count % 5) * 24;
    const layer = createTextLayer({
      x: Math.round((CANVAS_W - 940) / 2) + offset,
      y: Math.round((CANVAS_H - 220) / 2) + offset,
    });
    update((current) => ({ ...current, layers: [...current.layers, layer] }));
    selectLayer(layer.id);
    setFocusToken((value) => value + 1);
  }, [selectLayer, update]);

  const addSticker = useCallback(
    (sticker) => {
      const width = sticker.width || 300;
      const height = sticker.height || 180;
      const layer = createImageLayer(sticker.src || svgDataUrl(sticker.svg), width, height, {
        x: Math.round((CANVAS_W - width) / 2),
        y: Math.round((CANVAS_H - height) / 2),
        w: width,
        h: height,
        fit: 'contain',
        radius: 0,
        name: sticker.name,
        customName: sticker.name,
      });
      update((current) => ({ ...current, layers: [...current.layers, layer] }));
      selectLayer(layer.id);
      setStickerLibraryOpen(false);
      notify(`${sticker.name} sticker added`);
    },
    [notify, selectLayer, update]
  );

  const addImageFiles = useCallback(
    async (files, options = {}) => {
      const list = Array.from(files || []).filter((file) => file.type.startsWith('image/'));
      if (!list.length) {
        notify('Images only');
        return;
      }
      const limited = list.slice(0, 10);
      const prepared = [];
      for (const file of limited) {
        try {
          const src = await readFileAsDataURL(file);
          const dims = await imageDimensions(src);
          prepared.push({ src, w: dims.w, h: dims.h, name: cleanName(file.name) });
        } catch {
          notify('Could not read image');
        }
      }
      if (!prepared.length) return;

      const wasEmpty = docRef.current.layers.length === 0;
      const backgroundSingle =
        !!options.asBackground || (!!options.autoBackground && wasEmpty && prepared.length === 1);
      const newLayers = prepared.map((item, index) => {
        if (backgroundSingle) {
          return createImageLayer(item.src, item.w, item.h, {
            x: 0,
            y: 0,
            w: CANVAS_W,
            h: CANVAS_H,
            fit: 'cover',
            radius: 0,
            name: item.name,
          });
        }
        const maxW = 760;
        const maxH = 520;
        const scale = Math.min(maxW / item.w, maxH / item.h, 1);
        const width = Math.max(40, Math.round(item.w * scale));
        const height = Math.max(40, Math.round(item.h * scale));
        const offset = (index % 4) * 26;
        return createImageLayer(item.src, item.w, item.h, {
          x: Math.round((CANVAS_W - width) / 2) + offset,
          y: Math.round((CANVAS_H - height) / 2) + offset,
          w: width,
          h: height,
          fit: 'cover',
          radius: 12,
          name: item.name,
        });
      });

      update((current) => ({ ...current, layers: [...current.layers, ...newLayers] }));
      selectLayer(newLayers[newLayers.length - 1].id);
    },
    [notify, selectLayer, update]
  );

  const duplicateLayer = useCallback(
    (id) => {
      const source = docRef.current.layers.find((layer) => layer.id === id);
      if (!source) return;
      const copy = {
        ...source,
        id: uid(),
        groupId: null,
        customName: source.customName || '',
        x: source.x + 28,
        y: source.y + 28,
        filters: source.filters ? { ...source.filters } : undefined,
        crop: source.crop ? { ...source.crop } : undefined,
      };
      update((current) => ({ ...current, layers: [...current.layers, copy] }));
      selectLayer(copy.id);
      if (copy.type === 'text') setFocusToken((value) => value + 1);
    },
    [selectLayer, update]
  );

  const deleteSelection = useCallback(() => {
    const ids = selectedIds.length ? selectedIds : selectedId ? [selectedId] : [];
    if (!ids.length) return;
    const set = new Set(ids);
    update((current) => ({
      ...current,
      layers: current.layers.filter((layer) => !set.has(layer.id)),
    }));
    clearSelection();
    setCropLayerId((current) => (set.has(current) ? null : current));
    notify(`${ids.length} ${ids.length === 1 ? 'layer' : 'layers'} deleted`);
  }, [clearSelection, notify, selectedId, selectedIds, update]);

  const toggleVisibility = useCallback(
    (id) => {
      updateLayer(id, (layer) => ({ hidden: !layer.hidden }));
    },
    [updateLayer]
  );

  const toggleLock = useCallback(
    (id) => {
      updateLayer(id, (layer) => ({ locked: !layer.locked }));
    },
    [updateLayer]
  );

  const renameLayer = useCallback(
    (id, name) => {
      updateLayer(id, { customName: String(name ?? '').slice(0, 80) });
    },
    [updateLayer]
  );

  const moveLayer = useCallback(
    (id, direction) => {
      update((current) => {
        const index = current.layers.findIndex((layer) => layer.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= current.layers.length) return current;
        const layers = [...current.layers];
        [layers[index], layers[target]] = [layers[target], layers[index]];
        return { ...current, layers };
      });
    },
    [update]
  );

  const bringToFront = useCallback(
    (id) => {
      update((current) => {
        const layer = current.layers.find((item) => item.id === id);
        if (!layer) return current;
        return {
          ...current,
          layers: [...current.layers.filter((item) => item.id !== id), layer],
        };
      });
    },
    [update]
  );

  const sendToBack = useCallback(
    (id) => {
      update((current) => {
        const layer = current.layers.find((item) => item.id === id);
        if (!layer) return current;
        return {
          ...current,
          layers: [layer, ...current.layers.filter((item) => item.id !== id)],
        };
      });
    },
    [update]
  );

  const groupSelection = useCallback(() => {
    if (selectedIds.length < 2) {
      notify('Select at least two layers to group');
      return;
    }
    const groupId = uid();
    updateLayers(selectedIds, { groupId });
    notify(`${selectedIds.length} layers grouped`);
  }, [notify, selectedIds, updateLayers]);

  const ungroupSelection = useCallback(() => {
    if (!selectedIds.length) return;
    updateLayers(selectedIds, { groupId: null });
    notify('Group removed');
  }, [notify, selectedIds, updateLayers]);

  const alignSelection = useCallback(
    (edge) => {
      const layers = docRef.current.layers.filter((layer) => selectedIds.includes(layer.id));
      if (layers.length < 2) {
        notify('Select at least two layers to align');
        return;
      }
      const bounds = selectionBounds(layers);
      if (!bounds) return;
      updateLayers(selectedIds, (layer) => {
        const box = layerBounds(layer);
        let dx = 0;
        let dy = 0;
        if (edge === 'left') dx = bounds.x - box.x;
        if (edge === 'hcenter') dx = bounds.x + bounds.w / 2 - (box.x + box.w / 2);
        if (edge === 'right') dx = bounds.x + bounds.w - (box.x + box.w);
        if (edge === 'top') dy = bounds.y - box.y;
        if (edge === 'vcenter') dy = bounds.y + bounds.h / 2 - (box.y + box.h / 2);
        if (edge === 'bottom') dy = bounds.y + bounds.h - (box.y + box.h);
        return { x: layer.x + dx, y: layer.y + dy };
      });
    },
    [notify, selectedIds, updateLayers]
  );

  const distributeSelection = useCallback(
    (axis) => {
      const layers = docRef.current.layers.filter((layer) => selectedIds.includes(layer.id));
      if (layers.length < 3) {
        notify('Select at least three layers to distribute');
        return;
      }
      const items = layers
        .map((layer) => ({ layer, box: layerBounds(layer) }))
        .sort((a, b) =>
          axis === 'x'
            ? a.box.x + a.box.w / 2 - (b.box.x + b.box.w / 2)
            : a.box.y + a.box.h / 2 - (b.box.y + b.box.h / 2)
        );
      const first = items[0].box;
      const last = items[items.length - 1].box;
      const start = axis === 'x' ? first.x + first.w / 2 : first.y + first.h / 2;
      const end = axis === 'x' ? last.x + last.w / 2 : last.y + last.h / 2;
      const step = (end - start) / (items.length - 1);
      const deltas = new Map();
      items.forEach((item, index) => {
        if (index === 0 || index === items.length - 1) return;
        const center = axis === 'x' ? item.box.x + item.box.w / 2 : item.box.y + item.box.h / 2;
        deltas.set(item.layer.id, start + step * index - center);
      });
      updateLayers([...deltas.keys()], (layer) => {
        const delta = deltas.get(layer.id) || 0;
        return axis === 'x' ? { x: layer.x + delta } : { y: layer.y + delta };
      });
    },
    [notify, selectedIds, updateLayers]
  );

  const makeBackground = useCallback(
    (id) => {
      update((current) => {
        const layer = current.layers.find((item) => item.id === id);
        if (!layer) return current;
        const updated = {
          ...layer,
          x: 0,
          y: 0,
          w: CANVAS_W,
          h: CANVAS_H,
          fit: 'cover',
          radius: 0,
        };
        return {
          ...current,
          layers: [updated, ...current.layers.filter((item) => item.id !== id)],
        };
      });
      notify('Image set as background');
    },
    [notify, update]
  );

  const fillCanvas = useCallback(
    (id) => {
      updateLayer(id, {
        x: 0,
        y: 0,
        w: CANVAS_W,
        h: CANVAS_H,
        rotation: 0,
        radius: 0,
        fit: 'cover',
      });
      notify('Image fills the canvas');
    },
    [notify, updateLayer]
  );

  const placeLayer = useCallback(
    (id, placement) => {
      update((current) => ({
        ...current,
        layers: current.layers.map((layer) => {
          if (layer.id !== id) return layer;
          let { x, y } = layer;
          if (placement === 'left') x = 0;
          if (placement === 'hcenter') x = (CANVAS_W - layer.w) / 2;
          if (placement === 'right') x = CANVAS_W - layer.w;
          if (placement === 'top') y = 0;
          if (placement === 'vcenter') y = (CANVAS_H - layer.h) / 2;
          if (placement === 'bottom') y = CANVAS_H - layer.h;
          return { ...layer, x, y };
        }),
      }));
    },
    [update]
  );

  const applyCrop = useCallback(
    (result) => {
      if (!cropLayerId) return;
      const patch = { crop: result.crop };
      if (result.src && result.src !== cropLayer?.src) {
        patch.src = result.src;
        patch.naturalW = result.naturalW;
        patch.naturalH = result.naturalH;
      }
      updateLayer(cropLayerId, patch);
      setCropLayerId(null);
      notify('Image cropped');
    },
    [cropLayer, cropLayerId, notify, updateLayer]
  );

  const openExport = useCallback(() => setExportDialogOpen(true), []);

  const runExport = useCallback(
    async (options = {}) => {
      if (exporting) return;
      setExporting(true);
      const payload = {
        ...options,
        selectedIds,
      };
      const format = (options.format || 'png').toUpperCase();
      try {
        await downloadThumbnail(docRef.current, payload);
        notify(
          payload.selectedOnly
            ? `${format} selection saved`
            : `${format} ${options.scale === 2 ? '2560 × 1440' : '1280 × 720'} saved`
        );
        setExportDialogOpen(false);
      } catch (error) {
        console.error('Export error:', error);
        // Fonts may not be ready on the first attempt; retry once after a short delay.
        try {
          await new Promise((resolve) => setTimeout(resolve, 300));
          await downloadThumbnail(docRef.current, payload);
          notify(
            payload.selectedOnly
              ? `${format} selection saved`
              : `${format} ${options.scale === 2 ? '2560 × 1440' : '1280 × 720'} saved (retry)`
          );
          setExportDialogOpen(false);
        } catch (secondError) {
          console.error('Export retry failed:', secondError);
          notify(
            secondError?.message === 'Nothing visible is selected'
              ? 'Select a visible layer to export'
              : 'Could not export image'
          );
        }
      } finally {
        setExporting(false);
      }
    },
    [exporting, notify, selectedIds]
  );

  const copySelection = useCallback(
    async (options = {}) => {
      if (copying) return;
      setCopying(true);
      try {
        await copyThumbnail(docRef.current, { ...options, selectedIds });
        notify('PNG copied to clipboard');
        setExportDialogOpen(false);
      } catch (error) {
        console.error('Copy error:', error);
        notify(
          error?.message === 'Clipboard images are not supported'
            ? 'Clipboard images are not supported in this browser'
            : error?.message === 'Nothing visible is selected'
              ? 'Select a visible layer to copy'
              : 'Could not copy image'
        );
      } finally {
        setCopying(false);
      }
    },
    [copying, notify, selectedIds]
  );

  const handleClearCanvas = useCallback(() => {
    reset(initialDoc());
    clearSelection();
    setCropLayerId(null);
    notify('Canvas cleared');
  }, [clearSelection, notify, reset]);

  const handleNewProject = useCallback(() => {
    const next = initialDoc();
    reset(next);
    clearSelection();
    setCropLayerId(null);
    setSaveState('saving');
    saveStoredDoc(next).then((ok) => setSaveState(ok ? 'saved' : 'error'));
    notify('New project — undo to restore the previous one');
  }, [clearSelection, notify, reset]);

  const handleOpenProject = useCallback(() => {
    projectInputRef.current?.click();
  }, []);

  const applyProject = useCallback((next) => {
    // reset() pushes the current composition onto the undo stack.
    reset(next);
    ensureFontsForDoc(next);
    clearSelection();
    setCropLayerId(null);
    setSaveState('saving');
    saveStoredDoc(next).then((ok) => setSaveState(ok ? 'saved' : 'error'));
    notify('Project opened — undo to restore the previous work');
  }, [clearSelection, notify, reset]);

  const handleProjectFile = useCallback(
    async (event) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const next = parseProject(text);
        if (!next) {
          notify('Not a frame. project file');
          return;
        }
        if (docRef.current.layers.length) {
          setConfirmDialog({
            title: 'Open another project?',
            message: `“${file.name}” replaces the current composition. You can undo afterwards, but saving a project file is safer.`,
            confirmLabel: 'Open project',
            onConfirm: () => applyProject(next),
          });
          return;
        }
        applyProject(next);
      } catch {
        notify('Could not open project');
      }
    },
    [applyProject, notify]
  );

  const handleSaveProject = useCallback(() => {
    downloadProject(docRef.current);
    notify('Project file saved');
  }, [notify]);

  const togglePreview = useCallback(() => setPreview((value) => !value), []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      // Never let global shortcuts reach the document while a dialog or the
      // eyedropper overlay is open, or while the project is still restoring.
      if (saveState === 'loading' || eyedropperOpen || document.querySelector('[role="dialog"]')) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;

      if (!mod && event.key.toLowerCase() === 'i') {
        event.preventDefault();
        const bg = docRef.current.background;
        if (selectedLayer?.type === 'text') {
          openEyedropperWithCapture(
            (hex) => updateLayer(selectedLayer.id, { color: hex }),
            'Text color'
          );
        } else if (selectedLayer?.type === 'image') {
          openEyedropperWithCapture(
            (hex) => updateLayer(selectedLayer.id, {
              overlayColor: hex,
              overlayOpacity: selectedLayer.overlayOpacity || 1,
            }),
            'Overlay color'
          );
        } else {
          openEyedropperWithCapture(
            (hex) => updateBackground(bg.type === 'gradient' ? { from: hex } : { color: hex }),
            bg.type === 'gradient' ? 'Gradient from' : 'Canvas color'
          );
        }
        return;
      }

      if (mod && event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        handleSaveProject();
        return;
      }
      if (mod && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        handleOpenProject();
        return;
      }
      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        openExport();
        return;
      }
      if (mod && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        selectMany(docRef.current.layers.filter((layer) => !layer.hidden).map((layer) => layer.id));
        return;
      }
      if (mod && event.key.toLowerCase() === 'g') {
        event.preventDefault();
        if (event.shiftKey) ungroupSelection();
        else groupSelection();
        return;
      }
      if (mod && event.key.toLowerCase() === 'd' && selectedId) {
        event.preventDefault();
        duplicateLayer(selectedId);
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && (selectedId || selectedIds.length)) {
        event.preventDefault();
        deleteSelection();
        return;
      }
      if (event.key === 'Escape') {
        clearSelection();
        return;
      }
      if (selectedIds.length && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        const movable = selectedLayers.filter((layer) => !layer.locked).map((layer) => layer.id);
        if (movable.length) {
          updateLayers(movable, (layer) => ({ x: layer.x + dx, y: layer.y + dy }));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    clearSelection,
    cropLayerId,
    deleteSelection,
    duplicateLayer,
    exportDialogOpen,
    eyedropperOpen,
    groupSelection,
    handleOpenProject,
    handleSaveProject,
    openEyedropperWithCapture,
    openExport,
    redo,
    saveState,
    selectedId,
    selectedIds,
    selectedLayer,
    selectedLayers,
    selectMany,
    stickerLibraryOpen,
    undo,
    ungroupSelection,
    updateBackground,
    updateLayers,
    updateLayer,
  ]);

  const addFromInput = (event, options) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length) addImageFiles(files, options);
  };

  return (
    <div className="app">
      <TopBar
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onExport={openExport}
        exporting={exporting}
        onNewProject={handleNewProject}
        onOpenProject={handleOpenProject}
        onSaveProject={handleSaveProject}
        onTemplates={() => setTemplateLibraryOpen(true)}
        saveState={saveState}
        preview={preview}
        onTogglePreview={togglePreview}
        onSearchPreview={() => setSearchPreviewOpen(true)}
      />

      <main className="workspace">
        <LayersPanel
          layers={doc.layers}
          background={doc.background}
          selectedIds={selectedIds}
          activeId={selectedId}
          onSelect={selectLayer}
          onToggleVisibility={toggleVisibility}
          onToggleLock={toggleLock}
          onRename={renameLayer}
          onMove={moveLayer}
          onAddText={addText}
          onAddImage={() => imageInputRef.current?.click()}
          onOpenStickers={() => setStickerLibraryOpen(true)}
        />

        <CanvasStage
          doc={doc}
          selectedIds={selectedIds}
          preview={preview}
          previewMode={previewMode}
          hydrating={saveState === 'loading'}
          onPreviewModeChange={setPreviewMode}
          onSelect={selectLayer}
          onSelectMany={selectMany}
          onUpdateLayer={updateLayer}
          onAddBackground={() => bgInputRef.current?.click()}
          onAddText={addText}
          onDropFiles={(files) => addImageFiles(files, { autoBackground: true })}
          onEditText={(id) => {
            selectLayer(id);
            setFocusToken((value) => value + 1);
          }}
          canvasClipRef={canvasClipRef}
        />

        <Inspector
          layers={selectedLayers}
          activeId={selectedId}
          background={doc.background}
          focusToken={focusToken}
          onUpdateLayer={updateLayer}
          onUpdateBackground={updateBackground}
          onPlace={placeLayer}
          onDuplicate={() => selectedLayer && duplicateLayer(selectedLayer.id)}
          onDelete={deleteSelection}
          onBringToFront={() => selectedLayer && bringToFront(selectedLayer.id)}
          onSendToBack={() => selectedLayer && sendToBack(selectedLayer.id)}
          onMakeBackground={makeBackground}
          onFillCanvas={fillCanvas}
          onStartCrop={setCropLayerId}
          onClearCanvas={handleClearCanvas}
          onAlign={alignSelection}
          onDistribute={distributeSelection}
          onGroup={groupSelection}
          onUngroup={ungroupSelection}
          onToggleLock={toggleLock}
          onRename={renameLayer}
          onTextStyle={onTextStyle}
          setTextStyles={setTextStyles}
          textStyles={textStyles}
          layersCount={doc.layers.length}
          openEyedropper={openEyedropperWithCapture}
        />
      </main>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => addFromInput(event, { asBackground: false })}
      />
      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => addFromInput(event, { asBackground: true })}
      />
      <input
        ref={projectInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={handleProjectFile}
      />

      {cropLayer ? (
        <CropDialog
          layer={cropLayer}
          onApply={applyCrop}
          onCancel={() => setCropLayerId(null)}
        />
      ) : null}

      {stickerLibraryOpen ? (
        <StickerLibrary onAdd={addSticker} onClose={() => setStickerLibraryOpen(false)} />
      ) : null}

      {exportDialogOpen ? (
        <ExportDialog
          selectedCount={visibleSelectedIds.length}
          exporting={exporting}
          copying={copying}
          onClose={() => setExportDialogOpen(false)}
          onExport={runExport}
          onCopy={copySelection}
        />
      ) : null}

      {templateLibraryOpen ? (
        <TemplateLibrary
          templates={layoutTemplates}
          onApply={applyTemplate}
          onSaveAsTemplate={saveAsTemplate}
          onDelete={deleteTemplate}
          onClose={() => setTemplateLibraryOpen(false)}
        />
      ) : null}

      {templateNameDialog ? (
        <TemplateNameDialog
          defaultName={templateNameDialog.defaultName}
          onSave={templateNameDialog.onSave}
          onClose={() => setTemplateNameDialog(null)}
        />
      ) : null}

      {searchPreviewOpen ? (
        <SearchResultsPreview doc={doc} onClose={() => setSearchPreviewOpen(false)} />
      ) : null}

      {confirmDialog ? (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          cancelLabel={confirmDialog.cancelLabel}
          tone={confirmDialog.tone}
          onConfirm={confirmDialog.onConfirm}
          onClose={() => setConfirmDialog(null)}
        />
      ) : null}

      {saveState === 'loading' ? (
        <div className="boot-overlay" role="status" aria-live="polite">
          <div className="boot-card">
            <span className="boot-spinner" aria-hidden="true" />
            <div>
              <strong>Restoring your project…</strong>
              <span>One moment while the autosave loads.</span>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="toast" role="status" aria-live="polite">{toast}</div>
      ) : null}

      <ColorPickerTool
        isOpen={eyedropperOpen}
        snapshotRef={snapshotRef}
        anchorRef={canvasClipRef}
        onPickColor={handlePickColor}
        onClose={closeEyedropper}
      />
    </div>
  );
}
