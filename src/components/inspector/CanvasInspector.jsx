import { useEffect, useRef, useState } from 'react';
import { Dices, Image as ImageIcon, Plus, Trash2, X } from 'lucide-react';
import { GRADIENT_PRESETS, SOLID_PRESETS, hexToCss } from '../../lib/editor';
import {
  addBrandColor,
  getBrandPalette,
  getRecentColors,
  removeBrandColor,
  subscribeColors,
} from '../../lib/colors';
import { ColorField, Section, Segmented, Slider } from '../ui';

export default function CanvasInspector({
  background,
  onUpdateBackground,
  onClear,
  layersCount,
  openEyedropper,
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [palette, setPalette] = useState(getBrandPalette);
  const [recent, setRecent] = useState(getRecentColors);
  const [draft, setDraft] = useState('#d7ff3e');
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  useEffect(
    () =>
      subscribeColors(() => {
        setPalette(getBrandPalette());
        setRecent(getRecentColors());
      }),
    [],
  );

  const update = (patch) => onUpdateBackground(patch);
  const gradient = background.type === 'gradient';

  const requestClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setConfirmClear(false), 3200);
      return;
    }
    clearTimeout(timerRef.current);
    setConfirmClear(false);
    onClear();
  };

  const randomGradient = () => {
    const preset = GRADIENT_PRESETS[Math.floor(Math.random() * GRADIENT_PRESETS.length)];
    update({
      type: 'gradient',
      from: preset.from,
      to: preset.to,
      angle: Math.floor(Math.random() * 24) * 15,
    });
  };

  return (
    <div className="inspector-body">
      <Section title="Canvas background">
        <Segmented
          value={background.type}
          onChange={(value) => update({ type: value })}
          options={[
            { value: 'solid', label: 'Color' },
            { value: 'gradient', label: 'Gradient' },
          ]}
        />

        {gradient ? (
          <>
            <div className="grid-2">
              <ColorField
                label="From"
                value={background.from}
                onChange={(value) => update({ from: value })}
                onEyedropper={() =>
                  openEyedropper?.((hex) => update({ from: hex }), 'Gradient from')
                }
              />
              <ColorField
                label="To"
                value={background.to}
                onChange={(value) => update({ to: value })}
                onEyedropper={() => openEyedropper?.((hex) => update({ to: hex }), 'Gradient to')}
              />
            </div>
            <Slider
              label="Angle"
              value={background.angle}
              min={0}
              max={360}
              suffix="°"
              onChange={(value) => update({ angle: value })}
            />
          </>
        ) : (
          <ColorField
            label="Color"
            value={background.color}
            onChange={(value) => update({ color: value, type: 'solid' })}
            onEyedropper={() =>
              openEyedropper?.((hex) => update({ color: hex, type: 'solid' }), 'Background color')
            }
          />
        )}
      </Section>

      <Section
        title={gradient ? 'Gradient presets' : 'Palette'}
        action={
          gradient ? (
            <button
              type="button"
              className="icon-btn"
              title="Random gradient"
              onClick={randomGradient}
            >
              <Dices size={14} />
            </button>
          ) : null
        }
      >
        {gradient ? (
          <div className="gradient-grid">
            {GRADIENT_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                className={`gradient-tile ${
                  background.from === preset.from && background.to === preset.to ? 'active' : ''
                }`}
                style={{
                  background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                }}
                onClick={() =>
                  update({
                    type: 'gradient',
                    from: preset.from,
                    to: preset.to,
                    angle: preset.angle,
                  })
                }
              >
                <span>{preset.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="swatch-grid">
            {SOLID_PRESETS.map((color) => (
              <button
                key={color}
                type="button"
                className={`swatch ${background.color.toLowerCase() === color.toLowerCase() ? 'active' : ''}`}
                style={{ background: color }}
                title={color}
                onClick={() => update({ type: 'solid', color })}
              />
            ))}
            <button
              type="button"
              className="btn btn-secondary btn-sm swatch-random"
              onClick={randomGradient}
            >
              <Dices size={13} /> Random gradient
            </button>
          </div>
        )}
      </Section>

      <Section title="Brand palette">
        <div className="brand-add">
          <label className="color-swatch" style={{ background: draft }} title="Brand color">
            <input
              type="color"
              value={hexToCss(draft)}
              onChange={(event) => setDraft(event.target.value)}
              aria-label="New brand color"
            />
          </label>
          <input
            className="text-input"
            value={draft}
            spellCheck={false}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Brand color HEX"
          />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(draft.trim())) {
                setPalette(addBrandColor(draft));
              }
            }}
          >
            <Plus size={13} /> Add
          </button>
        </div>
        {palette.length ? (
          <div className="brand-swatches">
            {palette.map((color) => (
              <span key={color} className="brand-swatch-wrap">
                <button
                  type="button"
                  className="swatch"
                  style={{ background: color }}
                  title={`Use ${color}`}
                  onClick={() => update({ type: 'solid', color })}
                />
                <button
                  type="button"
                  className="brand-remove"
                  title={`Remove ${color}`}
                  aria-label={`Remove ${color}`}
                  onClick={() => setPalette(removeBrandColor(color))}
                >
                  <X size={9} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="section-hint">Save the colors you use most and reuse them in one click.</p>
        )}
        {recent.length ? (
          <div className="recent-colors">
            <span className="control-label">Recent</span>
            <div className="swatch-grid compact">
              {recent.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="swatch"
                  style={{ background: color }}
                  title={color}
                  onClick={() => update({ type: 'solid', color })}
                />
              ))}
            </div>
          </div>
        ) : null}
      </Section>

      <div className="canvas-tip">
        <ImageIcon size={15} />
        <div>
          <b>A background image is just a layer</b>
          <span>
            Upload an image, then click “Set as background”. You can move, crop and filter it like
            any other layer.
          </span>
        </div>
      </div>

      <div className="canvas-settings-meta">
        <span>Canvas size</span>
        <b>1280 × 720 · 16:9</b>
      </div>

      <div className="bottombar">
        <button
          type="button"
          className={`btn btn-sm ${confirmClear ? 'btn-danger' : 'btn-secondary'}`}
          onClick={requestClear}
        >
          <Trash2 size={13} />
          {confirmClear ? 'Press again' : 'Clear canvas'}
        </button>
        <span className="hint">
          {layersCount} {layersCount === 1 ? 'layer' : 'layers'}
        </span>
      </div>
    </div>
  );
}
