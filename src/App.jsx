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
import ConfirmDialog from './components/ConfirmDialog';
import HotkeysDialog from './components/HotkeysDialog';
import ProjectsDialog from './components/ProjectsDialog';
import { useHistory } from './lib/useHistory';
import { useLayerActions } from './lib/useLayerActions';
import { useTemplates } from './lib/useTemplates';
import { usePersistence } from './lib/usePersistence';
import { useProjects } from './lib/useProjects';
import { useHotkeys } from './lib/useHotkeys';
import { initialDoc, selectionArea } from './lib/editor';
import { copyThumbnail, downloadThumbnail } from './lib/exportThumbnail';
import { useEyedropper } from './lib/eyedropper';
import { ensureFontsForDoc } from './components/FontLoader';
import ColorPickerTool from './components/ColorPickerTool';
import { downloadProject, loadTextStyles, parseProject, saveStoredDoc } from './lib/storage';
import { imagesFromClipboardEvent } from './lib/files';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;

export default function App() {
  const { doc, update, undo, redo, reset, replace, canUndo, canRedo } = useHistory(initialDoc());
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
  const [textStyles, setTextStyles] = useState([]);
  const [templateLibraryOpen, setTemplateLibraryOpen] = useState(false);
  const [templateNameDialog, setTemplateNameDialog] = useState(null);
  const [searchPreviewOpen, setSearchPreviewOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [hotkeysOpen, setHotkeysOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [zoom, setZoom] = useState(1);

  const toastTimer = useRef(null);
  const bgInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const projectInputRef = useRef(null);
  const canvasClipRef = useRef(null);
  const {
    isOpen: eyedropperOpen,
    snapshotRef,
    openEyedropper,
    closeEyedropper,
    captureSnapshot,
    handlePickColor,
  } = useEyedropper();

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
    [applySelection, clearSelection],
  );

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
      const next = additive
        ? [...new Set([...selectedIdsRef.current, ...expanded])]
        : [...expanded];
      applySelection(next);
    },
    [applySelection],
  );

  const notify = useCallback((message, action = null) => {
    setToast({ message, action });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 2800);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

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
    [update],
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
    [update],
  );

  const updateBackground = useCallback(
    (patch) => {
      update((current) => ({
        ...current,
        background: { ...current.background, ...patch },
      }));
    },
    [update],
  );

  const layerActions = useLayerActions({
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
  });

  const templates = useTemplates({
    docRef,
    reset,
    clearSelection,
    setCropLayerId,
    notify,
    setTemplateLibraryOpen,
    setConfirmDialog,
    setTemplateNameDialog,
  });

  const { saveState, setSaveState, autosavedAt, backup, refreshBackup } = usePersistence({
    doc,
    docRef,
    replace,
    clearSelection,
    notify,
  });

  const projects = useProjects({ notify });
  const {
    saveAs: saveProjectAs,
    rename: renameProject,
    duplicate: duplicateProject,
    remove: removeProject,
  } = projects;

  const selectedLayers = doc.layers.filter((layer) => selectedIds.includes(layer.id));
  const selectedLayer = selectedLayers.length === 1 ? selectedLayers[0] : null;
  const cropLayer =
    doc.layers.find((layer) => layer.id === cropLayerId && layer.type === 'image') || null;
  const visibleSelectedIds = selectedIds.filter((id) =>
    doc.layers.some((layer) => layer.id === id && !layer.hidden),
  );
  const selectionSize = selectionArea(
    doc.layers.filter((layer) => selectedIds.includes(layer.id) && !layer.hidden),
  );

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

  useEffect(() => {
    if (cropLayerId && !doc.layers.some((layer) => layer.id === cropLayerId)) {
      setCropLayerId(null);
    }
  }, [cropLayerId, doc.layers]);

  useEffect(() => {
    let cancelled = false;
    loadTextStyles().then((styles) => {
      if (!cancelled) setTextStyles(styles);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Pasting an image straight from the OS clipboard adds it to the canvas.
  useEffect(() => {
    const handlePaste = (event) => {
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable)
        return;
      if (saveState === 'loading' || document.querySelector('[role="dialog"]')) return;
      const files = imagesFromClipboardEvent(event);
      if (!files.length) return;
      event.preventDefault();
      layerActions.addImageFiles(files, { autoBackground: true });
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [layerActions, saveState]);

  const openEyedropperWithCapture = useCallback(
    async (onPick) => {
      const ok = await captureSnapshot(docRef.current);
      if (!ok) {
        notify('Could not read canvas colors');
        return;
      }
      openEyedropper(onPick);
    },
    [captureSnapshot, notify, openEyedropper],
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
    [cropLayer, cropLayerId, notify, updateLayer],
  );

  const openExport = useCallback(() => setExportDialogOpen(true), []);

  const runExport = useCallback(
    async (options = {}) => {
      if (exporting) return;
      setExporting(true);
      const payload = { ...options, selectedIds };
      const format = (options.format || 'png').toUpperCase();
      try {
        await downloadThumbnail(docRef.current, payload);
        notify(
          payload.selectedOnly
            ? `${format} selection saved`
            : `${format} ${options.scale === 2 ? '2560 × 1440' : '1280 × 720'} saved`,
        );
        setExportDialogOpen(false);
      } catch (error) {
        console.error('Export error:', error);
        try {
          await new Promise((resolve) => setTimeout(resolve, 300));
          await downloadThumbnail(docRef.current, payload);
          notify(
            payload.selectedOnly
              ? `${format} selection saved`
              : `${format} ${options.scale === 2 ? '2560 × 1440' : '1280 × 720'} saved (retry)`,
          );
          setExportDialogOpen(false);
        } catch (secondError) {
          console.error('Export retry failed:', secondError);
          notify(
            secondError?.message === 'Nothing visible is selected'
              ? 'Select a visible layer to export'
              : 'Could not export image',
          );
        }
      } finally {
        setExporting(false);
      }
    },
    [exporting, notify, selectedIds],
  );

  const copySelection = useCallback(
    async (options = {}) => {
      if (copying) return;
      setCopying(true);
      try {
        await copyThumbnail(docRef.current, { ...options, selectedIds });
        notify(options.selectedOnly ? 'Selection copied as PNG' : 'PNG copied to clipboard');
        setExportDialogOpen(false);
      } catch (error) {
        console.error('Copy error:', error);
        notify(
          error?.message === 'Clipboard images are not supported'
            ? 'Clipboard images are not supported in this browser'
            : error?.message === 'Nothing visible is selected'
              ? 'Select a visible layer to copy'
              : 'Could not copy image',
        );
      } finally {
        setCopying(false);
      }
    },
    [copying, notify, selectedIds],
  );

  const handleClearCanvas = useCallback(() => {
    reset(initialDoc());
    clearSelection();
    setCropLayerId(null);
    notify('Canvas cleared', { label: 'Undo', onClick: undo });
  }, [clearSelection, notify, reset, undo]);

  const applyDoc = useCallback(
    (next, { message, forceBackup = true } = {}) => {
      reset(next);
      ensureFontsForDoc(next);
      clearSelection();
      setCropLayerId(null);
      setSaveState('saving');
      const saved = saveStoredDoc(next, { forceBackup }).then((ok) => {
        setSaveState(ok ? 'saved' : 'error');
        return ok;
      });
      notify(message || 'Project opened — undo to restore the previous work', {
        label: 'Undo',
        onClick: undo,
      });
      return saved;
    },
    [clearSelection, notify, reset, setSaveState, undo],
  );

  const handleNewProject = useCallback(() => {
    applyDoc(initialDoc(), {
      message: 'New project — undo to restore the previous one',
    });
  }, [applyDoc]);

  const handleOpenProject = useCallback(() => {
    projectInputRef.current?.click();
  }, []);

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
            onConfirm: () =>
              applyDoc(next, { message: `Opened “${file.name}” — undo to restore previous work` }),
          });
          return;
        }
        applyDoc(next, { message: `Opened “${file.name}” — undo to restore previous work` });
      } catch {
        notify('Could not open project');
      }
    },
    [applyDoc, notify],
  );

  const handleSaveProject = useCallback(() => {
    downloadProject(docRef.current);
    notify('Project file saved');
  }, [notify]);

  const openProjects = useCallback(() => {
    setProjectsOpen(true);
    refreshBackup();
  }, [refreshBackup]);

  const handleSaveProjectAs = useCallback(
    async (name) => {
      setSavingProject(true);
      try {
        return await saveProjectAs(name, docRef.current);
      } finally {
        setSavingProject(false);
      }
    },
    [saveProjectAs],
  );

  const handleOpenSavedProject = useCallback(
    (project) => {
      const open = () => {
        setProjectsOpen(false);
        applyDoc(project.doc, {
          message: `Opened “${project.name}” — undo to restore previous work`,
        });
      };
      if (docRef.current.layers.length) {
        setConfirmDialog({
          title: `Open “${project.name}”?`,
          message:
            'This replaces the current composition with the saved project. You can undo afterwards, but saving the current work first is safer.',
          confirmLabel: 'Open project',
          onConfirm: open,
        });
        return;
      }
      open();
    },
    [applyDoc],
  );

  const handleRestoreBackup = useCallback(
    (entry) => {
      if (!entry?.doc) return;
      const when = Number(entry.savedAt)
        ? new Date(entry.savedAt).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })
        : 'an earlier autosave';
      setConfirmDialog({
        title: 'Restore the previous version?',
        message: `This replaces the current composition with the autosave from ${when}. You can undo afterwards.`,
        confirmLabel: 'Restore version',
        onConfirm: () => {
          setProjectsOpen(false);
          applyDoc(entry.doc, {
            message: 'Previous version restored — undo to go back',
          }).then(() => refreshBackup());
        },
      });
    },
    [applyDoc, refreshBackup],
  );

  const togglePreview = useCallback(() => setPreview((value) => !value), []);
  const openCtr = useCallback(() => setSearchPreviewOpen(true), []);
  const zoomIn = useCallback(() => setZoom((value) => Math.min(MAX_ZOOM, value * 1.2)), []);
  const zoomOut = useCallback(() => setZoom((value) => Math.max(MIN_ZOOM, value / 1.2)), []);
  const resetZoom = useCallback(() => setZoom(1), []);

  useHotkeys({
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
    deleteSelection: layerActions.deleteSelection,
    duplicateLayer: layerActions.duplicateLayer,
    groupSelection: layerActions.groupSelection,
    ungroupSelection: layerActions.ungroupSelection,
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
    copySelectedLayers: layerActions.copySelectedLayers,
    pasteLayers: layerActions.pasteLayers,
    hasClipboard: layerActions.hasClipboard,
    zoomIn,
    zoomOut,
    resetZoom,
  });

  const addFromInput = (event, options) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length) layerActions.addImageFiles(files, options);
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
        onProjects={openProjects}
        onTemplates={() => setTemplateLibraryOpen(true)}
        saveState={saveState}
        preview={preview}
        onTogglePreview={togglePreview}
        onSearchPreview={openCtr}
        onShowHotkeys={() => setHotkeysOpen(true)}
      />

      <main className="workspace">
        <LayersPanel
          layers={doc.layers}
          background={doc.background}
          selectedIds={selectedIds}
          activeId={selectedId}
          onSelect={selectLayer}
          onToggleVisibility={layerActions.toggleVisibility}
          onToggleLock={layerActions.toggleLock}
          onRename={layerActions.renameLayer}
          onMove={layerActions.moveLayer}
          onReorder={layerActions.reorderLayer}
          onAddText={layerActions.addText}
          onAddImage={() => imageInputRef.current?.click()}
          onOpenStickers={() => setStickerLibraryOpen(true)}
        />

        <CanvasStage
          doc={doc}
          selectedIds={selectedIds}
          preview={preview}
          previewMode={previewMode}
          hydrating={saveState === 'loading'}
          zoom={zoom}
          setZoom={setZoom}
          onPreviewModeChange={setPreviewMode}
          onSelect={selectLayer}
          onSelectMany={selectMany}
          onUpdateLayer={updateLayer}
          onDuplicateLayers={(ids, options) => layerActions.duplicateLayers(ids, options)}
          onAddBackground={() => bgInputRef.current?.click()}
          onAddText={layerActions.addText}
          onDropFiles={(files) => layerActions.addImageFiles(files, { autoBackground: true })}
          canvasClipRef={canvasClipRef}
        />

        <Inspector
          layers={selectedLayers}
          activeId={selectedId}
          background={doc.background}
          focusToken={focusToken}
          onUpdateLayer={updateLayer}
          onUpdateBackground={updateBackground}
          onPlace={layerActions.placeLayer}
          onDuplicate={() => selectedLayer && layerActions.duplicateLayer(selectedLayer.id)}
          onDelete={layerActions.deleteSelection}
          onBringToFront={() => selectedLayer && layerActions.bringToFront(selectedLayer.id)}
          onSendToBack={() => selectedLayer && layerActions.sendToBack(selectedLayer.id)}
          onMakeBackground={layerActions.makeBackground}
          onFillCanvas={layerActions.fillCanvas}
          onStartCrop={setCropLayerId}
          onClearCanvas={handleClearCanvas}
          onAlign={layerActions.alignSelection}
          onDistribute={layerActions.distributeSelection}
          onGroup={layerActions.groupSelection}
          onUngroup={layerActions.ungroupSelection}
          onToggleLock={layerActions.toggleLock}
          onRename={layerActions.renameLayer}
          onTextStyle={layerActions.applyTextStyle}
          setTextStyles={setTextStyles}
          textStyles={textStyles}
          layersCount={doc.layers.length}
          openEyedropper={openEyedropperWithCapture}
          onReplaceImage={layerActions.replaceImage}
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
        <CropDialog layer={cropLayer} onApply={applyCrop} onCancel={() => setCropLayerId(null)} />
      ) : null}

      {stickerLibraryOpen ? (
        <StickerLibrary
          onAdd={layerActions.addSticker}
          onClose={() => setStickerLibraryOpen(false)}
        />
      ) : null}

      {exportDialogOpen ? (
        <ExportDialog
          selectedCount={visibleSelectedIds.length}
          selectionSize={selectionSize}
          exporting={exporting}
          copying={copying}
          onClose={() => setExportDialogOpen(false)}
          onExport={runExport}
          onCopy={copySelection}
        />
      ) : null}

      {projectsOpen ? (
        <ProjectsDialog
          projects={projects.projects}
          loading={projects.loading}
          autosavedAt={autosavedAt}
          backup={backup}
          saving={savingProject}
          onSaveAs={handleSaveProjectAs}
          onOpen={handleOpenSavedProject}
          onRename={renameProject}
          onDuplicate={duplicateProject}
          onDelete={removeProject}
          onRestoreBackup={handleRestoreBackup}
          onClose={() => setProjectsOpen(false)}
        />
      ) : null}

      {templateLibraryOpen ? (
        <TemplateLibrary
          templates={templates.layoutTemplates}
          onApply={templates.applyTemplate}
          onSaveAsTemplate={templates.saveAsTemplate}
          onDelete={templates.deleteTemplate}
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

      {hotkeysOpen ? <HotkeysDialog onClose={() => setHotkeysOpen(false)} /> : null}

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
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.action ? (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                clearTimeout(toastTimer.current);
                setToast(null);
                toast.action.onClick?.();
              }}
            >
              {toast.action.label}
            </button>
          ) : null}
        </div>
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
