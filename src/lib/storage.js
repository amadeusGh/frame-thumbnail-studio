import {
  CANVAS_H,
  CANVAS_W,
  DEFAULT_FILTERS,
  clamp,
  createImageLayer,
  createTextLayer,
  hexToCss,
  normalizeBackground,
  normalizeCrop,
  normalizeTextStyle,
  uid,
} from './editor';

const STYLE_STORE = 'textStyles';
const TEMPLATE_STORE = 'layoutTemplates';
const PROJECT_STORE = 'projects';
const LOCAL_STYLE_KEY = 'frame.styles.v1';
const LOCAL_TEMPLATE_KEY = 'frame.templates.v1';
const LOCAL_PROJECT_KEY = 'frame.projects.v1';

const DB_NAME = 'frame-thumbnail-studio';
const DB_VERSION = 3;
const STORE = 'documents';
const CURRENT_KEY = 'current';
const BACKUP_KEY = 'backup';
const LOCAL_KEY = 'frame.doc.v1';
const LOCAL_BACKUP_KEY = 'frame.doc.backup.v1';

// The rolling backup is refreshed at most once per interval so it stays a
// genuinely earlier version instead of mirroring the latest autosave.
export const BACKUP_INTERVAL_MS = 2 * 60 * 1000;

let dbPromise = null;

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (event) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
        if (event.oldVersion < 2) {
          if (!db.objectStoreNames.contains(STYLE_STORE)) {
            db.createObjectStore(STYLE_STORE);
          }
          if (!db.objectStoreNames.contains(TEMPLATE_STORE)) {
            db.createObjectStore(TEMPLATE_STORE);
          }
        }
        if (event.oldVersion < 3 && !db.objectStoreNames.contains(PROJECT_STORE)) {
          db.createObjectStore(PROJECT_STORE);
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        // Let a newer version of the app upgrade the schema without being
        // blocked forever by an idle tab.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => reject(request.error || new Error('Could not open storage'));
      request.onblocked = () => reject(new Error('Storage upgrade is blocked by another tab'));
    }).catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

function num(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function safeImageSrc(src) {
  return typeof src === 'string' && /^(data:image\/|blob:)/i.test(src) ? src : null;
}

function normalizeFilters(input) {
  const filters = input && typeof input === 'object' ? input : {};
  return {
    brightness: clamp(num(filters.brightness, DEFAULT_FILTERS.brightness), 0, 300),
    contrast: clamp(num(filters.contrast, DEFAULT_FILTERS.contrast), 0, 300),
    saturation: clamp(num(filters.saturation, DEFAULT_FILTERS.saturation), 0, 300),
    hue: clamp(num(filters.hue, DEFAULT_FILTERS.hue), -180, 180),
    blur: clamp(num(filters.blur, DEFAULT_FILTERS.blur), 0, 50),
    grayscale: clamp(num(filters.grayscale, DEFAULT_FILTERS.grayscale), 0, 100),
    sepia: clamp(num(filters.sepia, DEFAULT_FILTERS.sepia), 0, 100),
  };
}

function normalizeLayer(layer) {
  if (!layer || typeof layer !== 'object') return null;
  if (layer.type !== 'text' && layer.type !== 'image') return null;

  let next;
  if (layer.type === 'image') {
    const src = safeImageSrc(layer.src);
    if (!src) return null;
    next = createImageLayer(
      src,
      num(layer.naturalW, CANVAS_W),
      num(layer.naturalH, CANVAS_H),
      layer,
    );
    next.crop = normalizeCrop(layer.crop);
    next.fit = ['cover', 'contain', 'fill'].includes(next.fit) ? next.fit : 'cover';
    next.naturalW = Math.max(1, num(next.naturalW, CANVAS_W));
    next.naturalH = Math.max(1, num(next.naturalH, CANVAS_H));
    next.filters = normalizeFilters(next.filters);
    next.overlayColor = hexToCss(next.overlayColor);
    next.overlayOpacity = clamp(num(next.overlayOpacity, 0), 0, 1);
    next.flipH = Boolean(next.flipH);
    next.flipV = Boolean(next.flipV);
  } else {
    next = createTextLayer(layer);
    next.text = typeof next.text === 'string' ? next.text.slice(0, 5000) : '';
    next.fontFamily =
      typeof next.fontFamily === 'string' && next.fontFamily.trim()
        ? next.fontFamily.trim().slice(0, 80)
        : 'Montserrat';
    next.fontSize = clamp(num(next.fontSize, 92), 8, 400);
    next.fontWeight = clamp(Math.round(num(next.fontWeight, 900) / 100) * 100, 100, 900);
    next.italic = Boolean(next.italic);
    next.align = ['left', 'center', 'right'].includes(next.align) ? next.align : 'center';
    next.verticalAlign = ['top', 'middle', 'bottom'].includes(next.verticalAlign)
      ? next.verticalAlign
      : 'middle';
    next.autoFit = Boolean(next.autoFit);
    next.color = hexToCss(next.color);
    next.lineHeight = clamp(num(next.lineHeight, 1.05), 0.5, 3);
    next.letterSpacing = clamp(num(next.letterSpacing, 0), -50, 100);
    next.uppercase = Boolean(next.uppercase);
    next.bgEnabled = Boolean(next.bgEnabled);
    next.bgColor = hexToCss(next.bgColor);
    next.bgOpacity = clamp(num(next.bgOpacity, 1), 0, 1);
    next.bgPadding = clamp(num(next.bgPadding, 24), 0, 200);
    next.bgRadius = clamp(num(next.bgRadius, 16), 0, 200);
    next.strokeEnabled = Boolean(next.strokeEnabled);
    next.strokeColor = hexToCss(next.strokeColor);
    next.strokeWidth = clamp(num(next.strokeWidth, 2), 0, 40);
    next.shadowEnabled = Boolean(next.shadowEnabled);
    next.shadowColor = hexToCss(next.shadowColor);
    next.shadowOpacity = clamp(num(next.shadowOpacity, 0.5), 0, 1);
    next.shadowBlur = clamp(num(next.shadowBlur, 26), 0, 120);
    next.shadowX = clamp(num(next.shadowX, 0), -120, 120);
    next.shadowY = clamp(num(next.shadowY, 10), -120, 120);
  }

  next.id = typeof layer.id === 'string' && layer.id ? layer.id : uid();
  next.x = num(next.x, 0);
  next.y = num(next.y, 0);
  next.w = Math.max(1, num(next.w, CANVAS_W));
  next.h = Math.max(1, num(next.h, CANVAS_H));
  next.rotation = num(next.rotation, 0);
  next.opacity = clamp(num(next.opacity, 1), 0, 1);
  next.hidden = Boolean(next.hidden);
  next.locked = Boolean(next.locked);
  next.groupId = typeof next.groupId === 'string' && next.groupId ? next.groupId : null;
  next.customName = typeof next.customName === 'string' ? next.customName.slice(0, 80) : '';
  next.radius = clamp(num(next.radius, 0), 0, 1000);
  return next;
}

/**
 * Accepts a document from IndexedDB, a project file, or an older build and
 * returns a safe document that the editor can render without surprises.
 */
export function normalizeDoc(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.layers)) return null;

  const background = normalizeBackground(input.background);
  const layers = [];
  const seen = new Set();
  for (const raw of input.layers) {
    const layer = normalizeLayer(raw);
    if (!layer) continue;
    if (seen.has(layer.id)) layer.id = uid();
    seen.add(layer.id);
    layers.push(layer);
  }
  return { background, layers };
}

function normalizeStyles(input) {
  return Array.isArray(input) ? input.map(normalizeTextStyle).filter(Boolean) : [];
}

/** Validates a saved layout template coming from storage or an import. */
export function normalizeTemplate(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.layers)) return null;
  const name =
    typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 60) : '';
  if (!name) return null;
  const layers = input.layers.map(normalizeLayer).filter(Boolean);
  if (!layers.length) return null;
  const thumb =
    typeof input.thumb === 'string' && /^data:image\//i.test(input.thumb) ? input.thumb : '';
  return {
    id: typeof input.id === 'string' && input.id ? input.id : uid(),
    name,
    thumb,
    layers,
    background: normalizeBackground(input.background),
  };
}

function normalizeTemplates(input) {
  return Array.isArray(input) ? input.map(normalizeTemplate).filter(Boolean) : [];
}

/** A saved project snapshot: a name, a normalized document and a small thumb. */
export function normalizeProject(input) {
  if (!input || typeof input !== 'object') return null;
  const doc = normalizeDoc(input.doc);
  if (!doc) return null;
  const name =
    typeof input.name === 'string' && input.name.trim()
      ? input.name.trim().slice(0, 60)
      : 'Untitled project';
  const updatedAt = Number(input.updatedAt);
  const createdAt = Number(input.createdAt);
  return {
    id: typeof input.id === 'string' && input.id ? input.id : uid(),
    name,
    doc,
    thumb: typeof input.thumb === 'string' && /^data:image\//i.test(input.thumb) ? input.thumb : '',
    createdAt: Number.isFinite(createdAt)
      ? createdAt
      : Number.isFinite(updatedAt)
        ? updatedAt
        : Date.now(),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
  };
}

export function sortProjects(projects) {
  return [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
}

function shouldRefreshBackup(current, backup, savedAt, force) {
  if (!current || !current.doc) return false;
  if (force) return true;
  if (!backup || !backup.doc) return true;
  const sourceAt = Number(backup.sourceSavedAt ?? backup.savedAt);
  if (!Number.isFinite(sourceAt)) return true;
  return savedAt - sourceAt >= BACKUP_INTERVAL_MS;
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

export async function loadStoredBackup() {
  try {
    const db = await openDatabase();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const request = tx.objectStore(STORE).get(BACKUP_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    if (record && record.doc) {
      const doc = normalizeDoc(record.doc);
      if (doc) {
        return {
          doc,
          savedAt: record.savedAt || null,
          backedUpAt: record.backedUpAt || null,
        };
      }
    }
  } catch {
    /* fall through to localStorage */
  }

  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const doc = normalizeDoc(parsed.doc || parsed);
      if (doc) {
        return {
          doc,
          savedAt: parsed.savedAt || null,
          backedUpAt: parsed.backedUpAt || null,
        };
      }
    }
  } catch {
    /* ignore broken local storage */
  }

  return null;
}

export async function saveStoredDoc(doc, options = {}) {
  const payload = { doc, savedAt: Date.now() };
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      let current = null;
      let backup = null;
      let pending = 2;

      const commit = () => {
        pending -= 1;
        if (pending > 0) return;
        if (
          current &&
          current.doc &&
          shouldRefreshBackup(current, backup, payload.savedAt, options.forceBackup)
        ) {
          const sourceAt = current.savedAt || payload.savedAt;
          store.put(
            {
              doc: current.doc,
              savedAt: sourceAt,
              sourceSavedAt: sourceAt,
              backedUpAt: payload.savedAt,
            },
            BACKUP_KEY,
          );
        }
        store.put(payload, CURRENT_KEY);
      };

      const currentRequest = store.get(CURRENT_KEY);
      currentRequest.onsuccess = () => {
        current = currentRequest.result || null;
        commit();
      };
      currentRequest.onerror = () => reject(currentRequest.error);

      const backupRequest = store.get(BACKUP_KEY);
      backupRequest.onsuccess = () => {
        backup = backupRequest.result || null;
        commit();
      };
      backupRequest.onerror = () => reject(backupRequest.error);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      let current = null;
      let backup = null;
      try {
        const raw = localStorage.getItem(LOCAL_KEY);
        if (raw) current = JSON.parse(raw);
      } catch {}
      try {
        const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
        if (raw) backup = JSON.parse(raw);
      } catch {}
      if (
        current &&
        current.doc &&
        shouldRefreshBackup(current, backup, payload.savedAt, options.forceBackup)
      ) {
        const sourceAt = current.savedAt || payload.savedAt;
        localStorage.setItem(
          LOCAL_BACKUP_KEY,
          JSON.stringify({
            doc: current.doc,
            savedAt: sourceAt,
            sourceSavedAt: sourceAt,
            backedUpAt: payload.savedAt,
          }),
        );
      }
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
      tx.objectStore(STORE).delete(BACKUP_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LOCAL_KEY);
    localStorage.removeItem(LOCAL_BACKUP_KEY);
  } catch {
    /* ignore */
  }
}

// Saved project snapshots
function readLocalProjects() {
  try {
    const raw = localStorage.getItem(LOCAL_PROJECT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalProjects(projects) {
  localStorage.setItem(LOCAL_PROJECT_KEY, JSON.stringify(projects));
}

export async function loadProjects() {
  try {
    const db = await openDatabase();
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readonly');
      const request = tx.objectStore(PROJECT_STORE).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
    return sortProjects(records.map(normalizeProject).filter(Boolean));
  } catch {
    /* fall through to localStorage */
  }
  return sortProjects(readLocalProjects().map(normalizeProject).filter(Boolean));
}

export async function saveProjectRecord(project) {
  const normalized = normalizeProject(project);
  if (!normalized) return null;
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readwrite');
      tx.objectStore(PROJECT_STORE).put(normalized, normalized.id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return normalized;
  } catch {
    try {
      const projects = readLocalProjects();
      const index = projects.findIndex((item) => item && item.id === normalized.id);
      if (index >= 0) projects[index] = normalized;
      else projects.push(normalized);
      writeLocalProjects(projects);
      return normalized;
    } catch {
      return null;
    }
  }
}

export async function deleteProjectRecord(id) {
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PROJECT_STORE, 'readwrite');
      tx.objectStore(PROJECT_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      writeLocalProjects(readLocalProjects().filter((item) => item && item.id !== id));
      return true;
    } catch {
      return false;
    }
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

// Text Styles storage
export async function loadTextStyles() {
  try {
    const db = await openDatabase();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STYLE_STORE, 'readonly');
      const request = tx.objectStore(STYLE_STORE).get('all');
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    if (record && Array.isArray(record.styles)) return normalizeStyles(record.styles);
  } catch {
    /* fall through to localStorage */
  }
  try {
    const raw = localStorage.getItem(LOCAL_STYLE_KEY);
    if (raw) return normalizeStyles(JSON.parse(raw));
  } catch {}
  return [];
}

export async function saveTextStyles(styles) {
  const payload = { styles: normalizeStyles(styles), savedAt: Date.now() };
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STYLE_STORE, 'readwrite');
      tx.objectStore(STYLE_STORE).put(payload, 'all');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      localStorage.setItem(LOCAL_STYLE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
}

// Layout Templates storage
export async function loadLayoutTemplates() {
  try {
    const db = await openDatabase();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(TEMPLATE_STORE, 'readonly');
      const request = tx.objectStore(TEMPLATE_STORE).get('all');
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
    if (record && Array.isArray(record.templates)) return normalizeTemplates(record.templates);
  } catch {
    /* fall through to localStorage */
  }
  try {
    const raw = localStorage.getItem(LOCAL_TEMPLATE_KEY);
    if (raw) return normalizeTemplates(JSON.parse(raw));
  } catch {}
  return [];
}

export async function saveLayoutTemplates(templates) {
  const payload = { templates: normalizeTemplates(templates), savedAt: Date.now() };
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(TEMPLATE_STORE, 'readwrite');
      tx.objectStore(TEMPLATE_STORE).put(payload, 'all');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      localStorage.setItem(LOCAL_TEMPLATE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }
}

// Ensure object stores exist
export async function ensureAuxStores() {
  try {
    const db = await openDatabase();
    if (
      !db.objectStoreNames.contains(STYLE_STORE) ||
      !db.objectStoreNames.contains(TEMPLATE_STORE)
    ) {
      // Need to reopen with version bump - but we can't easily do that.
      // For now just return; stores will be created on next upgrade.
    }
  } catch {}
}
