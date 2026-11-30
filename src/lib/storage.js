import {
  CANVAS_H,
  CANVAS_W,
  DEFAULT_BACKGROUND,
  clamp,
  createImageLayer,
  createTextLayer,
  normalizeCrop,
  uid,
} from './editor';

const DB_NAME = 'frame-thumbnail-studio';
const DB_VERSION = 1;
const STORE = 'documents';
const CURRENT_KEY = 'current';
const LOCAL_KEY = 'frame.doc.v1';

let dbPromise = null;

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open storage'));
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function finite(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function normalizeLayer(layer) {
  if (!layer || typeof layer !== 'object') return null;
  if (layer.type !== 'text' && layer.type !== 'image') return null;

  let next;
  if (layer.type === 'image') {
    if (typeof layer.src !== 'string' || !layer.src) return null;
    next = createImageLayer(layer.src, layer.naturalW, layer.naturalH, layer);
    next.crop = normalizeCrop(layer.crop);
    next.fit = ['cover', 'contain', 'fill'].includes(next.fit) ? next.fit : 'cover';
    next.naturalW = Math.max(1, finite(next.naturalW, CANVAS_W));
    next.naturalH = Math.max(1, finite(next.naturalH, CANVAS_H));
  } else {
    next = createTextLayer(layer);
  }

  next.id = typeof layer.id === 'string' && layer.id ? layer.id : uid();
  next.x = finite(next.x, 0);
  next.y = finite(next.y, 0);
  next.w = Math.max(1, finite(next.w, CANVAS_W));
  next.h = Math.max(1, finite(next.h, CANVAS_H));
  next.rotation = finite(next.rotation, 0);
  next.opacity = clamp(finite(next.opacity, 1), 0, 1);
  next.hidden = Boolean(next.hidden);
  next.locked = Boolean(next.locked);
  next.groupId = typeof next.groupId === 'string' && next.groupId ? next.groupId : null;
  next.customName = typeof next.customName === 'string' ? next.customName.slice(0, 80) : '';
  next.radius = Math.max(0, finite(next.radius, 0));
  return next;
}

/**
 * Accepts a document from IndexedDB, a project file, or an older build and
 * returns a safe document that the editor can render without surprises.
 */
export function normalizeDoc(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.layers)) return null;

  const background = {
    ...DEFAULT_BACKGROUND,
    ...(input.background && typeof input.background === 'object' ? input.background : {}),
  };
  if (background.type !== 'solid' && background.type !== 'gradient') {
    background.type = 'gradient';
  }

  const layers = input.layers.map(normalizeLayer).filter(Boolean);
  return { background, layers };
}

export async function loadStoredDoc() {
  try {
    const db = await openDatabase();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(CURRENT_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    if (record && record.doc) {
      const doc = normalizeDoc(record.doc);
      if (doc) return { doc, savedAt: record.savedAt || null };
    }
  } catch {
    /* fall through to localStorage */
  }

  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const doc = normalizeDoc(parsed.doc || parsed);
      if (doc) return { doc, savedAt: parsed.savedAt || null };
    }
  } catch {
    /* ignore broken local storage */
  }

  return null;
}

export async function saveStoredDoc(doc) {
  const payload = { doc, savedAt: Date.now() };
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(payload, CURRENT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
}

export async function clearStoredDoc() {
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(CURRENT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch {
    /* ignore */
  }
}

export function downloadProject(doc) {
  const payload = {
    app: 'frame.',
    version: 1,
    savedAt: new Date().toISOString(),
    doc,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `frame-project-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function parseProject(text) {
  try {
    const parsed = JSON.parse(text);
    return normalizeDoc(parsed && parsed.doc ? parsed.doc : parsed);
  } catch {
    return null;
  }
}
