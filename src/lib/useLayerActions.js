import { useCallback, useRef } from 'react';
import {
  CANVAS_H,
  CANVAS_W,
  cloneLayer,
  cloneLayers,
  createImageLayer,
  createTextLayer,
  layerBounds,
  pickTextStyle,
  selectionBounds,
  svgDataUrl,
  uid,
} from './editor';
import { cleanName, imageDimensions, readFileAsDataURL } from './files';

/**
 * All document mutations for layers: adding, duplicating, deleting, reordering,
 * grouping, aligning and replacing images. Keeps App focused on orchestration.
 */
export function useLayerActions({
  docRef,
  update,
  updateLayer,
  updateLayers,
  selectLayer,
  applySelection,
  clearSelection,
  notify,
  undo,
  selectedIds,
  selectedId,
  setFocusToken,
  setCropLayerId,
}) {
  const clipboardRef = useRef([]);
  const pasteOffsetRef = useRef(0);

  const addText = useCallback(() => {
    const count = docRef.current.layers.filter((layer) => layer.type === 'text').length;
    const offset = (count % 5) * 24;
    const layer = createTextLayer({
      x: Math.round((CANVAS_W - 940) / 2) + offset,
      y: Math.round((CANVAS_H - 220) / 2) + offset,
    });
    update((current) => ({ ...current, layers: [...current.layers, layer] }));
    selectLayer(layer.id);
    setFocusToken?.((value) => value + 1);
  }, [docRef, selectLayer, setFocusToken, update]);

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
      notify(`${sticker.name} sticker added`);
    },
    [notify, selectLayer, update],
  );

  const addImageFiles = useCallback(
    async (files, options = {}) => {
      const list = Array.from(files || []).filter((file) =>
        String(file?.type || '').startsWith('image/'),
      );
      if (!list.length) {
        notify('Images only');
        return [];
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
      if (!prepared.length) return [];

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
      return newLayers;
    },
    [docRef, notify, selectLayer, update],
  );

  const duplicateLayers = useCallback(
    (ids, options = {}) => {
      const idSet = new Set(ids);
      const sources = docRef.current.layers.filter((layer) => idSet.has(layer.id));
      if (!sources.length) return [];
      const copies = cloneLayers(sources, { offset: options.offset ?? 28 });
      update((current) => ({ ...current, layers: [...current.layers, ...copies] }));
      return copies;
    },
    [docRef, update],
  );

  const duplicateLayer = useCallback(
    (id) => {
      const source = docRef.current.layers.find((layer) => layer.id === id);
      if (!source) return null;
      const copy = cloneLayer(source, { x: source.x + 28, y: source.y + 28, groupId: null });
      update((current) => ({ ...current, layers: [...current.layers, copy] }));
      selectLayer(copy.id);
      if (copy.type === 'text') setFocusToken?.((value) => value + 1);
      return copy;
    },
    [docRef, selectLayer, setFocusToken, update],
  );

  const copySelectedLayers = useCallback(() => {
    const idSet = new Set(selectedIds.length ? selectedIds : selectedId ? [selectedId] : []);
    if (!idSet.size) {
      notify('Select a layer to copy');
      return;
    }
    clipboardRef.current = docRef.current.layers
      .filter((layer) => idSet.has(layer.id))
      .map((layer) => cloneLayer(layer, { id: uid() }));
    pasteOffsetRef.current = 0;
    notify(
      `${clipboardRef.current.length} ${clipboardRef.current.length === 1 ? 'layer' : 'layers'} copied`,
    );
  }, [docRef, notify, selectedId, selectedIds]);

  const hasClipboard = useCallback(() => clipboardRef.current.length > 0, []);

  const pasteLayers = useCallback(() => {
    if (!clipboardRef.current.length) {
      notify('Nothing to paste yet — copy a layer first');
      return [];
    }
    pasteOffsetRef.current += 28;
    const copies = cloneLayers(clipboardRef.current, { offset: pasteOffsetRef.current });
    // Clipboard keeps stable group structure across pastes.
    const groupMap = new Map();
    for (const copy of copies) {
      if (!copy.groupId) continue;
      if (!groupMap.has(copy.groupId)) groupMap.set(copy.groupId, uid());
      copy.groupId = groupMap.get(copy.groupId);
    }
    update((current) => ({ ...current, layers: [...current.layers, ...copies] }));
    applySelection(copies.map((layer) => layer.id));
    notify(`${copies.length} ${copies.length === 1 ? 'layer' : 'layers'} pasted`);
    return copies;
  }, [applySelection, notify, update]);

  const deleteSelection = useCallback(() => {
    const ids = selectedIds.length ? selectedIds : selectedId ? [selectedId] : [];
    if (!ids.length) return;
    const set = new Set(ids);
    update((current) => ({
      ...current,
      layers: current.layers.filter((layer) => !set.has(layer.id)),
    }));
    clearSelection();
    setCropLayerId?.((current) => (set.has(current) ? null : current));
    notify(`${ids.length} ${ids.length === 1 ? 'layer' : 'layers'} deleted`, {
      label: 'Undo',
      onClick: undo,
    });
  }, [clearSelection, notify, selectedId, selectedIds, setCropLayerId, undo, update]);

  const toggleVisibility = useCallback(
    (id) => updateLayer(id, (layer) => ({ hidden: !layer.hidden })),
    [updateLayer],
  );

  const toggleLock = useCallback(
    (id) => updateLayer(id, (layer) => ({ locked: !layer.locked })),
    [updateLayer],
  );

  const renameLayer = useCallback(
    (id, name) => updateLayer(id, { customName: String(name ?? '').slice(0, 80) }),
    [updateLayer],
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
    [update],
  );

  const reorderLayer = useCallback(
    (sourceId, targetId) => {
      if (!sourceId || !targetId || sourceId === targetId) return;
      update((current) => {
        const from = current.layers.findIndex((layer) => layer.id === sourceId);
        const to = current.layers.findIndex((layer) => layer.id === targetId);
        if (from < 0 || to < 0 || from === to) return current;
        const layers = [...current.layers];
        const [moved] = layers.splice(from, 1);
        layers.splice(to, 0, moved);
        return { ...current, layers };
      });
    },
    [update],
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
    [update],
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
    [update],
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
    [docRef, notify, selectedIds, updateLayers],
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
            : a.box.y + a.box.h / 2 - (b.box.y + b.box.h / 2),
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
    [docRef, notify, selectedIds, updateLayers],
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
    [notify, update],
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
    [notify, updateLayer],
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
    [update],
  );

  const replaceImage = useCallback(
    async (id, file) => {
      if (!id || !file) return;
      try {
        const src = await readFileAsDataURL(file);
        const dims = await imageDimensions(src);
        updateLayer(id, {
          src,
          naturalW: dims.w,
          naturalH: dims.h,
          name: cleanName(file.name),
        });
        notify('Image replaced — filters, crop and frame kept');
      } catch {
        notify('Could not replace image');
      }
    },
    [notify, updateLayer],
  );

  const applyTextStyle = useCallback(
    (style) => {
      if (!selectedId) return;
      updateLayer(selectedId, pickTextStyle(style));
    },
    [selectedId, updateLayer],
  );

  return {
    addText,
    addSticker,
    addImageFiles,
    duplicateLayer,
    duplicateLayers,
    copySelectedLayers,
    pasteLayers,
    hasClipboard,
    deleteSelection,
    toggleVisibility,
    toggleLock,
    renameLayer,
    moveLayer,
    reorderLayer,
    bringToFront,
    sendToBack,
    groupSelection,
    ungroupSelection,
    alignSelection,
    distributeSelection,
    makeBackground,
    fillCanvas,
    placeLayer,
    replaceImage,
    applyTextStyle,
  };
}
