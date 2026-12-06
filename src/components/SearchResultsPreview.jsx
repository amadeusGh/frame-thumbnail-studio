import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CircleAlert,
  Mic,
  Monitor,
  Moon,
  Search,
  Smartphone,
  Sun,
  User,
  X,
} from 'lucide-react';
import { CANVAS_H, CANVAS_W, layerBounds } from '../lib/editor';
import { renderThumbnail } from '../lib/exportThumbnail';
import { useFocusTrap } from '../lib/useFocusTrap';

const FAKE_RESULTS = [
  {
    title: 'I Tried This For 30 Days — Here Is What Happened',
    channel: 'Creator Lab',
    meta: '1.2M views · 3 days ago',
    tone: ['#3a2a6d', '#7b4bd1'],
  },
  {
    title: 'The Truth Nobody Tells You About Starting Over',
    channel: 'Deep Dive',
    meta: '846K views · 1 week ago',
    tone: ['#123a4a', '#1f8fa6'],
  },
  {
    title: 'Why Everyone Is Switching To This In 2026',
    channel: 'Tech Signal',
    meta: '512K views · 5 days ago',
    tone: ['#4a2410', '#c26a2c'],
  },
  {
    title: 'I Built The Impossible In 24 Hours (Full Process)',
    channel: 'Build Mode',
    meta: '2.4M views · 2 weeks ago',
    tone: ['#20341a', '#5f9c3a'],
  },
];

function buildChecklist(doc) {
  const layers = doc.layers.filter((layer) => !layer.hidden);
  const textLayers = layers.filter((layer) => layer.type === 'text' && layer.text?.trim());
  const primary = textLayers.slice().sort((a, b) => b.fontSize - a.fontSize)[0] || null;
  const hasImage = layers.some((layer) => layer.type === 'image');
  const hasGradient = doc.background?.type === 'gradient';
  const headlineLength = primary ? primary.text.trim().length : 0;

  // Are all visible layers inside the 5% safe area of the canvas?
  const marginX = CANVAS_W * 0.05;
  const marginY = CANVAS_H * 0.05;
  const safe = layers.every((layer) => {
    if (layer.rotation) return true; // rotated layers are judged loosely
    const box = layerBounds(layer);
    return (
      box.x >= -1 &&
      box.y >= -1 &&
      box.x + box.w <= CANVAS_W + 1 &&
      box.y + box.h <= CANVAS_H + 1 &&
      box.x >= 0 &&
      box.y >= 0
    );
  });
  const insideSafe = layers.every((layer) => {
    if (layer.rotation) return true;
    const box = layerBounds(layer);
    return (
      box.x >= marginX &&
      box.y >= marginY &&
      box.x + box.w <= CANVAS_W - marginX &&
      box.y + box.h <= CANVAS_H - marginY
    );
  });

  return [
    {
      label: 'Bold headline present',
      hint: 'A large headline (40 px+) is the first thing people read.',
      pass: Boolean(primary && primary.fontSize >= 40),
    },
    {
      label: 'Heavy font weight',
      hint: 'Use 700–900 weight so the title stays legible when small.',
      pass: Boolean(primary && primary.fontWeight >= 700),
    },
    {
      label: 'Headline is short',
      hint: 'Keep it under ~60 characters — long titles get truncated in search.',
      pass: headlineLength > 0 && headlineLength <= 60,
    },
    {
      label: 'Contrast on text',
      hint: 'Add an outline or shadow so text pops on busy backgrounds.',
      pass: Boolean(primary && (primary.strokeEnabled || primary.shadowEnabled)),
    },
    {
      label: 'Visual background',
      hint: 'A photo or gradient beats a flat fill in the feed.',
      pass: hasImage || hasGradient,
    },
    {
      label: 'Layers stay on canvas',
      hint: 'Nothing is clipped at the edges of the 1280×720 frame.',
      pass: layers.length > 0 && safe,
    },
    {
      label: 'Respects the safe area',
      hint: 'Keep key elements inside the central 90% so nothing crops.',
      pass: layers.length > 0 && insideSafe,
    },
    {
      label: 'Not cluttered',
      hint: 'Aim for 8 or fewer visible layers for a clean composition.',
      pass: layers.length > 0 && layers.length <= 8,
    },
  ];
}

export default function SearchResultsPreview({ doc, onClose }) {
  const [theme, setTheme] = useState('dark');
  const [device, setDevice] = useState('desktop');
  const [thumbUrl, setThumbUrl] = useState(null);
  const [rendering, setRendering] = useState(true);
  const urlRef = useRef(null);
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    (async () => {
      try {
        const blob = await renderThumbnail(doc, { format: 'png', scale: 1 });
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        setThumbUrl(url);
      } catch {
        if (!cancelled) setThumbUrl(null);
      } finally {
        if (!cancelled) setRendering(false);
      }
    })();
    return () => {
      cancelled = true;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [doc]);

  const checklist = useMemo(() => buildChecklist(doc), [doc]);
  const score = checklist.filter((item) => item.pass).length;
  const total = checklist.length;
  const scoreLabel =
    score === total
      ? 'Great'
      : score >= total - 2
        ? 'Good'
        : score >= total - 4
          ? 'Needs work'
          : 'Weak';

  const primaryText =
    doc.layers
      .filter((layer) => layer.type === 'text' && !layer.hidden && layer.text?.trim())
      .sort((a, b) => b.fontSize - a.fontSize)[0]
      ?.text?.trim() || 'Your video title goes here';

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="sr-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Search results preview"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">CTR check</span>
            <h2>Search results preview</h2>
          </div>
          <div className="sr-toolbar">
            <div className="sr-seg" role="group" aria-label="Theme">
              <button
                type="button"
                className={theme === 'dark' ? 'active' : ''}
                title="Dark theme"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
              >
                <Moon size={13} /> Dark
              </button>
              <button
                type="button"
                className={theme === 'light' ? 'active' : ''}
                title="Light theme"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
              >
                <Sun size={13} /> Light
              </button>
            </div>
            <div className="sr-seg" role="group" aria-label="Device">
              <button
                type="button"
                className={device === 'desktop' ? 'active' : ''}
                title="Desktop layout"
                aria-pressed={device === 'desktop'}
                onClick={() => setDevice('desktop')}
              >
                <Monitor size={13} /> Desktop
              </button>
              <button
                type="button"
                className={device === 'mobile' ? 'active' : ''}
                title="Mobile layout"
                aria-pressed={device === 'mobile'}
                onClick={() => setDevice('mobile')}
              >
                <Smartphone size={13} /> Mobile
              </button>
            </div>
            <button
              type="button"
              className="icon-btn"
              title="Close"
              aria-label="Close"
              autoFocus
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="sr-body">
          <div className="sr-stage-wrap">
            <div className="sr-stage" data-theme={theme} data-device={device}>
              <div className="sr-page">
                <div className="sr-topbar">
                  <span className="sr-logo">
                    <span className="sr-logo-play" />
                    <b>YouTube</b>
                  </span>
                  <div className="sr-search">
                    <Search size={13} />
                    <span className="sr-search-text">how to grow on youtube</span>
                    <span className="sr-mic">
                      <Mic size={12} />
                    </span>
                  </div>
                  <div className="sr-top-actions">
                    <span className="sr-top-dot" />
                    <span className="sr-top-dot" />
                    <span className="sr-top-avatar">
                      <User size={12} />
                    </span>
                  </div>
                </div>

                <div className="sr-content">
                  <div className="sr-results">
                    <div className="sr-result sr-result-own">
                      <div className="sr-thumb">
                        {thumbUrl ? (
                          <img src={thumbUrl} alt="Your thumbnail" draggable={false} />
                        ) : (
                          <div className="sr-thumb-loading">
                            {rendering ? <span className="spinner" /> : 'No preview'}
                          </div>
                        )}
                        <span className="sr-thumb-time">12:34</span>
                      </div>
                      <div className="sr-info">
                        <h3 className="sr-title">{primaryText}</h3>
                        <p className="sr-meta">
                          Your channel <span>·</span> 128K views <span>·</span> 2 days ago
                        </p>
                        <p className="sr-desc">
                          This is exactly how your thumbnail appears on a real YouTube search page
                          at 168 × 94 px.
                        </p>
                        <span className="sr-own-badge">Your thumbnail</span>
                      </div>
                    </div>

                    {FAKE_RESULTS.map((item) => (
                      <div className="sr-result" key={item.title}>
                        <div
                          className="sr-thumb sr-thumb-fake"
                          style={{
                            background: `linear-gradient(135deg, ${item.tone[0]}, ${item.tone[1]})`,
                          }}
                        >
                          <span className="sr-thumb-time">8:07</span>
                        </div>
                        <div className="sr-info">
                          <h3 className="sr-title">{item.title}</h3>
                          <p className="sr-meta">
                            {item.channel} <span>·</span> {item.meta}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {device === 'desktop' ? (
                    <aside className="sr-rail">
                      <div className="sr-rail-card">
                        <h4>Related searches</h4>
                        <span className="sr-rail-item">youtube growth tips</span>
                        <span className="sr-rail-item">thumbnail design</span>
                        <span className="sr-rail-item">first 1000 subs</span>
                      </div>
                    </aside>
                  ) : null}
                </div>
              </div>
            </div>
            <p className="sr-note">
              Thumbnails render at their true 168 × 94 px size. Toggle theme and device to test
              readability in every context.
            </p>
          </div>

          <aside className="sr-check">
            <div className="sr-score">
              <div className={`sr-score-ring ${score === total ? 'is-perfect' : ''}`}>
                <span>{score}</span>
                <small>/{total}</small>
              </div>
              <div className="sr-score-text">
                <strong>{scoreLabel}</strong>
                <span>CTR checklist</span>
              </div>
            </div>

            <ul className="sr-list">
              {checklist.map((item) => (
                <li key={item.label} className={item.pass ? 'pass' : 'fail'}>
                  <span className="sr-check-icon">
                    {item.pass ? <Check size={12} /> : <CircleAlert size={12} />}
                  </span>
                  <span className="sr-check-copy">
                    <b>{item.label}</b>
                    <small>{item.hint}</small>
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </div>
  );
}
