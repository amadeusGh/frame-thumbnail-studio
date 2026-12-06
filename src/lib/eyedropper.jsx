import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CANVAS_H, CANVAS_W } from './editor';
import { renderThumbnail } from './exportThumbnail';

/* eslint-disable react-refresh/only-export-components */

const EyedropperContext = createContext(null);

export function EyedropperProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const snapshotRef = useRef(null);
  const pendingTargetRef = useRef(null);

  const closeEyedropper = useCallback(() => {
    setIsOpen(false);
    pendingTargetRef.current = null;
  }, []);

  /**
   * Renders the current document to a flat 1280x720 canvas so the eyedropper can
   * sample real pixels (backgrounds, images, text) instead of reading the DOM.
   */
  const captureSnapshot = useCallback(async (doc) => {
    if (!doc) {
      snapshotRef.current = null;
      return false;
    }
    try {
      const blob = await renderThumbnail(doc, { format: 'png', scale: 1 });
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = CANVAS_W;
      canvas.height = CANVAS_H;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, CANVAS_W, CANVAS_H);
      if (bitmap.close) bitmap.close();
      snapshotRef.current = canvas;
      return true;
    } catch {
      snapshotRef.current = null;
      return false;
    }
  }, []);

  const openEyedropper = useCallback((onPick) => {
    pendingTargetRef.current = onPick;
    setIsOpen(true);
  }, []);

  const handlePickColor = useCallback((hex) => {
    if (pendingTargetRef.current) pendingTargetRef.current(hex);
    setIsOpen(false);
    pendingTargetRef.current = null;
  }, []);

  const value = {
    isOpen,
    snapshotRef,
    openEyedropper,
    closeEyedropper,
    captureSnapshot,
    handlePickColor,
  };

  return <EyedropperContext.Provider value={value}>{children}</EyedropperContext.Provider>;
}

export function useEyedropper() {
  const ctx = useContext(EyedropperContext);
  if (!ctx) throw new Error('useEyedropper must be used inside EyedropperProvider');
  return ctx;
}
