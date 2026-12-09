import { useEffect } from 'react';

const NUDGE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/**
 * Global keyboard shortcuts. Kept out of App so the component stays readable.
 */
export function useHotkeys({
  saveState,
  eyedropperOpen,
  docRef,
  selectedId,
  selectedIds,
  selectedLayers,
  selectedLayer,
  undo,
  redo,
  clearSelection,
  selectMany,
  deleteSelection,
  duplicateLayer,
  groupSelection,
  ungroupSelection,
  updateLayers,
  updateLayer,
  updateBackground,
  openEyedropperWithCapture,
  handleSaveProject,
  handleOpenProject,
  openExport,
  togglePreview,
  openCtr,
  setHotkeysOpen,
  openProjects,
  copySelectedLayers,
  pasteLayers,
  hasClipboard,
  zoomIn,
  zoomOut,
  resetZoom,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (saveState === 'loading' || eyedropperOpen || document.querySelector('[role="dialog"]')) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (!mod && (event.key === '?' || (event.key === '/' && event.shiftKey))) {
        event.preventDefault();
        setHotkeysOpen((value) => !value);
        return;
      }

      if (!mod && key === 'i') {
        event.preventDefault();
        const bg = docRef.current.background;
        if (selectedLayer?.type === 'text') {
          openEyedropperWithCapture(
            (hex) => updateLayer(selectedLayer.id, { color: hex }),
            'Text color',
          );
        } else if (selectedLayer?.type === 'image') {
          openEyedropperWithCapture(
            (hex) =>
              updateLayer(selectedLayer.id, {
                overlayColor: hex,
                overlayOpacity: selectedLayer.overlayOpacity || 1,
              }),
            'Overlay color',
          );
        } else {
          openEyedropperWithCapture(
            (hex) => updateBackground(bg.type === 'gradient' ? { from: hex } : { color: hex }),
            bg.type === 'gradient' ? 'Gradient from' : 'Canvas color',
          );
        }
        return;
      }

      if (!mod && key === 'p') {
        event.preventDefault();
        togglePreview();
        return;
      }
      if (!mod && key === 'c' && !event.shiftKey) {
        event.preventDefault();
        openCtr();
        return;
      }

      if (mod && key === 'c') {
        if (selectedIds.length || selectedId) {
          event.preventDefault();
          copySelectedLayers();
        }
        return;
      }
      if (mod && key === 'v') {
        if (hasClipboard()) {
          event.preventDefault();
          pasteLayers();
        }
        return;
      }
      if (mod && (key === '=' || event.key === '+')) {
        event.preventDefault();
        zoomIn();
        return;
      }
      if (mod && event.key === '-') {
        event.preventDefault();
        zoomOut();
        return;
      }
      if (mod && event.key === '0') {
        event.preventDefault();
        resetZoom();
        return;
      }
      if (mod && event.shiftKey && key === 's') {
        event.preventDefault();
        handleSaveProject();
        return;
      }
      if (mod && event.shiftKey && key === 'p') {
        event.preventDefault();
        if (openProjects) openProjects();
        return;
      }
      if (mod && key === 'o') {
        event.preventDefault();
        handleOpenProject();
        return;
      }
      if (mod && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (mod && key === 's') {
        event.preventDefault();
        openExport();
        return;
      }
      if (mod && key === 'a') {
        event.preventDefault();
        selectMany(docRef.current.layers.filter((layer) => !layer.hidden).map((layer) => layer.id));
        return;
      }
      if (mod && key === 'g') {
        event.preventDefault();
        if (event.shiftKey) ungroupSelection();
        else groupSelection();
        return;
      }
      if (mod && key === 'd' && selectedId) {
        event.preventDefault();
        duplicateLayer(selectedId);
        return;
      }
      if (
        (event.key === 'Delete' || event.key === 'Backspace') &&
        (selectedId || selectedIds.length)
      ) {
        event.preventDefault();
        deleteSelection();
        return;
      }
      if (event.key === 'Escape') {
        clearSelection();
        return;
      }
      if (selectedIds.length && NUDGE_KEYS.includes(event.key)) {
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
    copySelectedLayers,
    deleteSelection,
    docRef,
    duplicateLayer,
    eyedropperOpen,
    groupSelection,
    handleOpenProject,
    handleSaveProject,
    hasClipboard,
    openCtr,
    openEyedropperWithCapture,
    openExport,
    openProjects,
    pasteLayers,
    redo,
    resetZoom,
    saveState,
    selectMany,
    selectedId,
    selectedIds,
    selectedLayer,
    selectedLayers,
    setHotkeysOpen,
    togglePreview,
    undo,
    ungroupSelection,
    updateBackground,
    updateLayer,
    updateLayers,
    zoomIn,
    zoomOut,
  ]);
}
