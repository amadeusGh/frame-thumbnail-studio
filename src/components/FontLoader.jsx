import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ExternalLink, Download, Check } from 'lucide-react';
import { FONTS } from '../lib/editor';
import { useFocusTrap } from '../lib/useFocusTrap';

/* eslint-disable react-refresh/only-export-components */

const STORAGE_KEY = 'frame.googleFonts.v1';

/** Curated list of popular Google Font families (names only — loaded on demand). */
const GOOGLE_FONTS = [
  // Sans
  'Inter',
  'Montserrat',
  'Manrope',
  'Rubik',
  'Roboto',
  'Roboto Condensed',
  'Outfit',
  'Plus Jakarta Sans',
  'DM Sans',
  'Space Grotesk',
  'Work Sans',
  'Poppins',
  'Nunito',
  'Nunito Sans',
  'Mulish',
  'Karla',
  'Figtree',
  'Sora',
  'Barlow',
  'Barlow Condensed',
  'Archivo',
  'Archivo Black',
  'Lexend',
  'Public Sans',
  'Jost',
  'Urbanist',
  'Cabin',
  'Quicksand',
  'Raleway',
  'Lato',
  'Open Sans',
  'Source Sans 3',
  'Fira Sans',
  'Titillium Web',
  // Serif
  'Playfair Display',
  'Merriweather',
  'Source Serif 4',
  'Libre Baskerville',
  'Crimson Text',
  'Spectral',
  'Bitter',
  'Lora',
  'EB Garamond',
  'Cormorant Garamond',
  'DM Serif Display',
  'DM Serif Text',
  'Abril Fatface',
  'Bodoni Moda',
  'Prata',
  'Zilla Slab',
  'Roboto Slab',
  // Display
  'Oswald',
  'Bebas Neue',
  'Unbounded',
  'Russo One',
  'Permanent Marker',
  'Fredoka',
  'Bangers',
  'Anton',
  'Alfa Slab One',
  'Righteous',
  'Bungee',
  'Black Ops One',
  'Teko',
  'Staatliches',
  'Passion One',
  'Lilita One',
  'Sigmar One',
  'Monoton',
  'Audiowide',
  // Mono
  'JetBrains Mono',
  'Fira Code',
  'Space Mono',
  'IBM Plex Mono',
  'Source Code Pro',
  'Inconsolata',
  'Roboto Mono',
  'Ubuntu Mono',
  'Courier Prime',
  // Handwriting
  'Caveat',
  'Patrick Hand',
  'Amatic SC',
  'Dancing Script',
  'Pacifico',
  'Kalam',
  'Indie Flower',
  'Shadows Into Light',
  'Satisfy',
  'Courgette',
  'Great Vibes',
  // Pixel / misc
  'Press Start 2P',
  'Silkscreen',
  'VT323',
  'Orbitron',
  'Exo 2',
  'Chakra Petch',
];

const CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'sans', name: 'Sans' },
  { id: 'serif', name: 'Serif' },
  { id: 'display', name: 'Display' },
  { id: 'mono', name: 'Mono' },
  { id: 'hand', name: 'Hand' },
];

const CATEGORY_SETS = {
  sans: [
    'Inter',
    'Montserrat',
    'Manrope',
    'Rubik',
    'Roboto',
    'Roboto Condensed',
    'Outfit',
    'Plus Jakarta Sans',
    'DM Sans',
    'Space Grotesk',
    'Work Sans',
    'Poppins',
    'Nunito',
    'Nunito Sans',
    'Mulish',
    'Karla',
    'Figtree',
    'Sora',
    'Barlow',
    'Barlow Condensed',
    'Archivo',
    'Archivo Black',
    'Lexend',
    'Public Sans',
    'Jost',
    'Urbanist',
    'Cabin',
    'Quicksand',
    'Raleway',
    'Lato',
    'Open Sans',
    'Source Sans 3',
    'Fira Sans',
    'Titillium Web',
  ],
  serif: [
    'Playfair Display',
    'Merriweather',
    'Source Serif 4',
    'Libre Baskerville',
    'Crimson Text',
    'Spectral',
    'Bitter',
    'Lora',
    'EB Garamond',
    'Cormorant Garamond',
    'DM Serif Display',
    'DM Serif Text',
    'Abril Fatface',
    'Bodoni Moda',
    'Prata',
    'Zilla Slab',
    'Roboto Slab',
  ],
  display: [
    'Oswald',
    'Bebas Neue',
    'Unbounded',
    'Russo One',
    'Permanent Marker',
    'Fredoka',
    'Bangers',
    'Anton',
    'Alfa Slab One',
    'Righteous',
    'Bungee',
    'Black Ops One',
    'Teko',
    'Staatliches',
    'Passion One',
    'Lilita One',
    'Sigmar One',
    'Monoton',
    'Audiowide',
  ],
  mono: [
    'JetBrains Mono',
    'Fira Code',
    'Space Mono',
    'IBM Plex Mono',
    'Source Code Pro',
    'Inconsolata',
    'Roboto Mono',
    'Ubuntu Mono',
    'Courier Prime',
  ],
  hand: [
    'Caveat',
    'Patrick Hand',
    'Amatic SC',
    'Dancing Script',
    'Pacifico',
    'Kalam',
    'Indie Flower',
    'Shadows Into Light',
    'Satisfy',
    'Courgette',
    'Great Vibes',
  ],
};

export function getLoadedFonts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

function persistFont(name) {
  try {
    const current = getLoadedFonts();
    if (!current.includes(name)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...current, name]));
    }
  } catch {
    /* ignore */
  }
}

const readyLinks = new WeakSet();

function fontCssUrl(name) {
  const family = name.replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?family=${family}:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,700&display=swap`;
}

export function injectFontLink(name) {
  if (typeof document === 'undefined' || !name) return null;
  const existing = Array.from(document.head.querySelectorAll('link[data-google-font]')).find(
    (link) => link.dataset.googleFont === name,
  );
  if (existing) return existing;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = fontCssUrl(name);
  link.dataset.googleFont = name;
  link.addEventListener('load', () => readyLinks.add(link), { once: true });
  link.addEventListener('error', () => readyLinks.add(link), { once: true });
  document.head.appendChild(link);
  return link;
}

function waitForStylesheet(link) {
  if (!link || readyLinks.has(link)) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      readyLinks.add(link);
      resolve();
    };
    link.addEventListener('load', finish, { once: true });
    link.addEventListener('error', finish, { once: true });
    setTimeout(finish, 3000);
  });
}

/**
 * Canvas metrics are the reliable way to tell a real font from the fallback:
 * document.fonts.check() returns true even for made-up families in Chrome.
 */
function isFontUsable(name) {
  if (typeof document === 'undefined') return true;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return true;
  const probe = 'Hamburgefontsiv 123';
  const width = (family) => {
    context.font = `64px ${family}`;
    return context.measureText(probe).width;
  };
  const mono = width('monospace');
  const serif = width('serif');
  return (
    Math.abs(width(`"${name}", monospace`) - mono) > 0.5 ||
    Math.abs(width(`"${name}", serif`) - serif) > 0.5
  );
}

export async function loadFont(name) {
  if (typeof document === 'undefined') return true;
  const link = injectFontLink(name);
  if (!document.fonts) return true;

  await waitForStylesheet(link);
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`400 24px "${name}"`),
        document.fonts.load(`700 24px "${name}"`),
        document.fonts.load(`900 24px "${name}"`),
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    return false;
  }
  return isFontUsable(name);
}

/** Loads every non-built-in Google Font referenced by a project. */
export function ensureFontsForDoc(doc) {
  if (!doc || !Array.isArray(doc.layers)) return;
  const builtIn = new Set(FONTS.map((font) => font.name));
  const families = new Set(
    doc.layers
      .filter((layer) => layer.type === 'text' && typeof layer.fontFamily === 'string')
      .map((layer) => layer.fontFamily.trim())
      .filter(Boolean),
  );
  for (const name of families) {
    if (builtIn.has(name)) continue;
    loadFont(name).then((ok) => {
      if (ok) persistFont(name);
    });
  }
}

/** Re-inject previously loaded fonts on app start so saved projects render. */
export function restoreLoadedFonts() {
  for (const name of getLoadedFonts()) {
    injectFontLink(name);
    if (document.fonts) {
      document.fonts.load(`700 24px "${name}"`).catch(() => {});
    }
  }
}

export default function FontLoaderModal({
  isOpen,
  onClose,
  onSelectFont,
  currentFont,
  error: initialError,
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [custom, setCustom] = useState('');
  const [loadingName, setLoadingName] = useState(null);
  const [error, setError] = useState(initialError || null);
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, isOpen);

  useEffect(() => {
    restoreLoadedFonts();
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setError(null);
      setLoadingName(null);
      setCustom('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const loaded = new Set(getLoadedFonts());

  const list = useMemo(() => {
    const base = category === 'all' ? GOOGLE_FONTS : CATEGORY_SETS[category] || [];
    const q = query.trim().toLowerCase();
    const matches = (name) => !q || name.toLowerCase().includes(q);
    const filtered = base.filter(matches);
    const loadedExtra = getLoadedFonts().filter((name) => !base.includes(name) && matches(name));
    return [...new Set([...loadedExtra, ...filtered])];
  }, [category, query]);

  const pick = async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    setLoadingName(trimmed);
    const ok = await loadFont(trimmed);
    setLoadingName(null);
    if (!ok) {
      setError(`Could not load “${trimmed}”. Check the spelling and your connection.`);
      return;
    }
    persistFont(trimmed);
    onSelectFont({ name: trimmed, label: trimmed });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="font-loader-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Google Fonts"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Fonts</span>
            <h2>Google Fonts library</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>

        <div className="font-loader-toolbar">
          <label className="font-search">
            <Search size={14} />
            <input
              className="text-input"
              placeholder="Search 80+ fonts…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
            {query ? (
              <button
                type="button"
                className="icon-btn font-search-clear"
                onClick={() => setQuery('')}
                title="Clear"
              >
                <X size={12} />
              </button>
            ) : null}
          </label>

          <div className="font-category-tabs">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`category-tab ${category === cat.id ? 'active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="font-loader-body">
          <div className="font-custom-row">
            <input
              className="text-input"
              placeholder="Or type any Google Font name, e.g. Bricolage Grotesque"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') pick(custom);
              }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => pick(custom)}
              disabled={!custom.trim()}
            >
              <Download size={13} /> Load
            </button>
          </div>

          {error ? <div className="font-error">{error}</div> : null}

          <div className="font-grid">
            {list.map((name) => {
              const isActive = currentFont === name;
              const isLoaded = loaded.has(name);
              return (
                <button
                  key={name}
                  type="button"
                  className={`font-card ${isActive ? 'active' : ''}`}
                  onClick={() => pick(name)}
                  onMouseEnter={() => injectFontLink(name)}
                >
                  <span className="font-preview" style={{ fontFamily: `"${name}", sans-serif` }}>
                    Aa
                  </span>
                  <span className="font-name">{name}</span>
                  {loadingName === name ? (
                    <span className="font-badge loading">Loading…</span>
                  ) : isLoaded ? (
                    <span className="font-badge loaded">
                      <Check size={10} />
                    </span>
                  ) : null}
                </button>
              );
            })}
            {list.length === 0 ? <div className="font-empty">No fonts match “{query}”</div> : null}
          </div>
        </div>

        <footer className="modal-foot">
          <span className="font-foot-note">
            Fonts load from Google Fonts and stay available offline after first use.
          </span>
          <a
            href="https://fonts.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            <ExternalLink size={13} /> Browse library
          </a>
        </footer>
      </section>
    </div>
  );
}
