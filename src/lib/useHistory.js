import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Small undo/redo store for the whole document.
 * Bursts of changes (typing, dragging, slider moves) are grouped into one
 * history step using a short debounce.
 */
export function useHistory(initial) {
  const [doc, setDoc] = useState(initial);
  const docRef = useRef(initial);
  const pastRef = useRef([]);
  const futureRef = useRef([]);
  const pendingRef = useRef(null);
  const timerRef = useRef(null);
  const [flags, setFlags] = useState({ canUndo: false, canRedo: false });

  const sync = useCallback(() => {
    setFlags({
      canUndo: pastRef.current.length > 0 || pendingRef.current !== null,
      canRedo: futureRef.current.length > 0,
    });
  }, []);

  const seal = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingRef.current !== null) {
      pastRef.current.push(pendingRef.current);
      if (pastRef.current.length > 80) pastRef.current.shift();
      pendingRef.current = null;
    }
  }, []);

  const update = useCallback(
    (updater) => {
      const prev = docRef.current;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!next || next === prev) return;
      if (pendingRef.current === null) {
        pendingRef.current = prev;
        futureRef.current = [];
      }
      docRef.current = next;
      setDoc(next);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        if (pendingRef.current !== null) {
          pastRef.current.push(pendingRef.current);
          if (pastRef.current.length > 80) pastRef.current.shift();
          pendingRef.current = null;
          sync();
        }
      }, 550);
      sync();
    },
    [sync],
  );

  const undo = useCallback(() => {
    seal();
    if (!pastRef.current.length) {
      sync();
      return;
    }
    const prev = pastRef.current.pop();
    futureRef.current.push(docRef.current);
    docRef.current = prev;
    setDoc(prev);
    sync();
  }, [seal, sync]);

  const redo = useCallback(() => {
    seal();
    if (!futureRef.current.length) {
      sync();
      return;
    }
    const next = futureRef.current.pop();
    pastRef.current.push(docRef.current);
    docRef.current = next;
    setDoc(next);
    sync();
  }, [seal, sync]);

  const reset = useCallback(
    (next) => {
      seal();
      if (docRef.current === next) return;
      pastRef.current.push(docRef.current);
      if (pastRef.current.length > 80) pastRef.current.shift();
      futureRef.current = [];
      docRef.current = next;
      setDoc(next);
      sync();
    },
    [seal, sync],
  );

  /**
   * Replaces the document without creating a history step. Used when a
   * restored or imported project becomes the new baseline.
   */
  const replace = useCallback(
    (next) => {
      seal();
      pastRef.current = [];
      futureRef.current = [];
      pendingRef.current = null;
      docRef.current = next;
      setDoc(next);
      sync();
    },
    [seal, sync],
  );

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return { doc, update, undo, redo, reset, replace, ...flags };
}
