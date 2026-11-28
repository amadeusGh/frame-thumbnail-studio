import { useCallback, useEffect, useRef, useState } from 'react';
import TopBar from './components/TopBar';
import LayersPanel from './components/LayersPanel';
import CanvasStage from './components/CanvasStage';
import Inspector from './components/Inspector';
import { useHistory } from './lib/useHistory';
import {
  CANVAS_H,
  CANVAS_W,
  createImageLayer,
  createTextLayer,
  initialDoc,
  uid,
} from './lib/editor';
import { downloadThumbnail } from './lib/exportThumbnail';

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
  const { doc, update, undo, redo, reset, canUndo, canRedo } = useHistory(initialDoc());
  const docRef = useRef(doc);
  docRef.current = doc;

  const [selectedId, setSelectedId] = useState(null);
  const [focusToken, setFocusToken] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const bgInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const selectedLayer = doc.layers.find((layer) => layer.id === selectedId) || null;

  const notify = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const updateLayer = useCallback(
    (id, patch) => {
      update((current) => ({
        ...current,
        layers: current.layers.map((layer) => {
          if (layer.id !== id) return layer;
          const next = typeof patch === 'function' ? patch(layer) : patch;
          return { ...layer, ...next };
        }),
      }));
    },
    [update]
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
    setSelectedId(layer.id);
    setFocusToken((value) => value + 1);
  }, [update]);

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
      setSelectedId(newLayers[newLayers.length - 1].id);
    },
    [notify, update]
  );

  const duplicateLayer = useCallback(
    (id) => {
      const source = docRef.current.layers.find((layer) => layer.id === id);
      if (!source) return;
      const copy = {
        ...source,
        id: uid(),
        x: source.x + 28,
        y: source.y + 28,
        filters: source.filters ? { ...source.filters } : undefined,
      };
      update((current) => ({ ...current, layers: [...current.layers, copy] }));
      setSelectedId(copy.id);
      if (copy.type === 'text') setFocusToken((value) => value + 1);
    },
    [update]
  );

  const deleteLayer = useCallback(
    (id) => {
      update((current) => ({
        ...current,
        layers: current.layers.filter((layer) => layer.id !== id),
      }));
      setSelectedId((current) => (current === id ? null : current));
    },
    [update]
  );

  const toggleVisibility = useCallback(
    (id) => {
      updateLayer(id, (layer) => ({ hidden: !layer.hidden }));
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

  const handleExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadThumbnail(docRef.current);
      notify('PNG 1280 × 720 saved');
    } catch (error) {
      console.error('Export error:', error);
      // Fonts may not be ready on the first attempt; retry once after a short delay.
      try {
        await new Promise(r => setTimeout(r, 300));
        await downloadThumbnail(docRef.current);
        notify('PNG 1280 × 720 saved (retry)');
      } catch (secondError) {
        console.error('Export retry failed:', secondError);
        notify('Could not export thumbnail');
      }
    } finally {
      setExporting(false);
    }
  }, [exporting, notify]);

  const handleClearCanvas = useCallback(() => {
    reset(initialDoc());
    setSelectedId(null);
    notify('Canvas cleared');
  }, [notify, reset]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;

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
        handleExport();
        return;
      }
      if (mod && event.key.toLowerCase() === 'd' && selectedId) {
        event.preventDefault();
        duplicateLayer(selectedId);
        return;
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId) {
        event.preventDefault();
        deleteLayer(selectedId);
        return;
      }
      if (event.key === 'Escape') {
        setSelectedId(null);
        return;
      }
      if (selectedId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        updateLayer(selectedId, (layer) => ({ x: layer.x + dx, y: layer.y + dy }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    deleteLayer,
    duplicateLayer,
    handleExport,
    redo,
    selectedId,
    undo,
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
        onExport={handleExport}
        exporting={exporting}
      />

      <main className="workspace">
        <LayersPanel
          layers={doc.layers}
          background={doc.background}
          selectedId={selectedLayer ? selectedId : null}
          onSelect={setSelectedId}
          onToggleVisibility={toggleVisibility}
          onMove={moveLayer}
          onAddText={addText}
          onAddImage={() => imageInputRef.current?.click()}
        />

        <CanvasStage
          doc={doc}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onUpdateLayer={updateLayer}
          onAddBackground={() => bgInputRef.current?.click()}
          onAddText={addText}
          onDropFiles={(files) => addImageFiles(files, { autoBackground: true })}
          onEditText={(id) => {
            setSelectedId(id);
            setFocusToken((value) => value + 1);
          }}
        />

        <Inspector
          layer={selectedLayer}
          background={doc.background}
          focusToken={focusToken}
          onUpdateLayer={updateLayer}
          onUpdateBackground={updateBackground}
          onPlace={placeLayer}
          onDuplicate={() => selectedLayer && duplicateLayer(selectedLayer.id)}
          onDelete={() => selectedLayer && deleteLayer(selectedLayer.id)}
          onBringToFront={() => selectedLayer && bringToFront(selectedLayer.id)}
          onSendToBack={() => selectedLayer && sendToBack(selectedLayer.id)}
          onMakeBackground={makeBackground}
          onClearCanvas={handleClearCanvas}
          layersCount={doc.layers.length}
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

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
