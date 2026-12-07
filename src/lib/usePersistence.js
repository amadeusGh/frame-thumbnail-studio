import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStoredBackup, loadStoredDoc, saveStoredDoc } from './storage';
import { ensureFontsForDoc, restoreLoadedFonts } from '../components/FontLoader';

/**
 * Restores the browser autosave once, then keeps the current document saved.
 * Extracted from App so the component only deals with composition.
 */
export function usePersistence({ doc, docRef, replace, clearSelection, notify }) {
  const [saveState, setSaveState] = useState('loading');
  const [autosavedAt, setAutosavedAt] = useState(null);
  const [backup, setBackup] = useState(null);
  const hydratedRef = useRef(false);
  const saveTimer = useRef(null);
  const saveToken = useRef(0);
  const saveErrorNotified = useRef(false);

  const refreshBackup = useCallback(async () => {
    const next = await loadStoredBackup();
    setBackup(next);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      restoreLoadedFonts();
      const stored = await loadStoredDoc();
      if (cancelled) return;
      if (stored?.doc && docRef.current.layers.length === 0) {
        replace(stored.doc);
        ensureFontsForDoc(stored.doc);
        clearSelection();
        notify('Restored your last project');
        setAutosavedAt(stored.savedAt || null);
      } else if (docRef.current.layers.length > 0) {
        saveStoredDoc(docRef.current);
        setAutosavedAt(Date.now());
      }
      hydratedRef.current = true;
      setSaveState('saved');
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSelection, docRef, notify, replace]);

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
      if (ok) setAutosavedAt(Date.now());
      if (!ok && !saveErrorNotified.current) {
        saveErrorNotified.current = true;
        notify('Autosave failed — save a project file to keep your work');
      }
    }, 1000);
    return () => clearTimeout(saveTimer.current);
  }, [doc, docRef, notify]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  return { saveState, setSaveState, autosavedAt, backup, refreshBackup };
}
