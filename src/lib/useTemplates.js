import { useCallback, useEffect, useState } from 'react';
import { generateTemplateThumb, uid } from './editor';
import { loadLayoutTemplates, saveLayoutTemplates } from './storage';
import { ensureFontsForDoc } from '../components/FontLoader';

const TEMPLATE_LAYER_KEYS = [
  'type',
  'x',
  'y',
  'w',
  'h',
  'rotation',
  'opacity',
  'hidden',
  'locked',
  'groupId',
  'fit',
  'radius',
  'crop',
  'name',
  'customName',
  'text',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'italic',
  'align',
  'verticalAlign',
  'autoFit',
  'color',
  'lineHeight',
  'letterSpacing',
  'uppercase',
  'bgEnabled',
  'bgColor',
  'bgOpacity',
  'bgPadding',
  'bgRadius',
  'strokeEnabled',
  'strokeColor',
  'strokeWidth',
  'shadowEnabled',
  'shadowColor',
  'shadowOpacity',
  'shadowBlur',
  'shadowX',
  'shadowY',
  'src',
  'naturalW',
  'naturalH',
  'overlayColor',
  'overlayOpacity',
  'flipH',
  'flipV',
  'filters',
];

function serializeLayer(layer) {
  const next = {};
  for (const key of TEMPLATE_LAYER_KEYS) {
    if (layer[key] !== undefined) next[key] = layer[key];
  }
  return next;
}

/** Loads, applies and stores reusable layout templates. */
export function useTemplates({
  docRef,
  reset,
  clearSelection,
  setCropLayerId,
  notify,
  setTemplateLibraryOpen,
  setConfirmDialog,
  setTemplateNameDialog,
}) {
  const [layoutTemplates, setLayoutTemplates] = useState([]);

  useEffect(() => {
    let cancelled = false;
    loadLayoutTemplates().then((templates) => {
      if (!cancelled) setLayoutTemplates(templates);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const commitTemplate = useCallback(
    (template) => {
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
      setCropLayerId?.(null);
      notify(`Template "${template.name}" applied — undo to restore the previous work`);
      setTemplateLibraryOpen(false);
    },
    [clearSelection, notify, reset, setCropLayerId, setTemplateLibraryOpen],
  );

  const applyTemplate = useCallback(
    (template) => {
      if (docRef.current.layers.length) {
        setConfirmDialog({
          title: `Apply “${template.name}”?`,
          message:
            'This replaces the current composition. You can undo afterwards, but saving a project file is safer.',
          confirmLabel: 'Apply template',
          onConfirm: () => commitTemplate(template),
        });
        return;
      }
      commitTemplate(template);
    },
    [commitTemplate, docRef, setConfirmDialog],
  );

  const saveTemplate = useCallback(
    async (name) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      try {
        const thumb = await generateTemplateThumb(docRef.current);
        const template = {
          id: uid(),
          name: trimmed,
          thumb,
          layers: docRef.current.layers.map(serializeLayer),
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
        notify(error?.message || 'Could not save template');
        throw error;
      }
    },
    [docRef, layoutTemplates, notify],
  );

  const saveAsTemplate = useCallback(() => {
    if (!docRef.current.layers.length) {
      notify('Nothing to save as template');
      return;
    }
    setTemplateNameDialog({ defaultName: 'My Template', onSave: saveTemplate });
  }, [docRef, notify, saveTemplate, setTemplateNameDialog]);

  const deleteTemplate = useCallback(
    async (id) => {
      const previous = layoutTemplates;
      const nextTemplates = previous.filter((template) => template.id !== id);
      setLayoutTemplates(nextTemplates);
      const ok = await saveLayoutTemplates(nextTemplates);
      if (!ok) {
        setLayoutTemplates(previous);
        notify('Could not delete template');
        return;
      }
      notify('Template deleted');
    },
    [layoutTemplates, notify],
  );

  return { layoutTemplates, applyTemplate, saveAsTemplate, deleteTemplate };
}
