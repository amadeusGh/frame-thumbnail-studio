import { useEffect, useRef, useState } from 'react';
import { Bold, CaseUpper, Copy, Expand, Italic, Star, Trash2 } from 'lucide-react';
import {
  DEFAULT_TEXT_STYLE,
  FONTS,
  FONT_WEIGHTS,
  SHADOW_PRESETS,
  STROKE_PRESETS,
  fitTextFontSize,
} from '../../lib/editor';
import { ColorField, NumberField, Section, Segmented, Slider, Switch } from '../ui';
import TextStyleDialog from '../TextStyleDialog';
import FontLoaderModal, { getLoadedFonts, loadFont } from '../FontLoader';
import { ALIGN_OPTIONS, VERTICAL_ALIGN_OPTIONS } from './options';
import LayerControls from './LayerControls';

function PresetRow({ presets, active, onApply }) {
  return (
    <div className="preset-row">
      {presets.map((preset) => (
        <button
          key={preset.name}
          type="button"
          className={`preset-chip ${active(preset) ? 'active' : ''}`}
          onClick={() => onApply(preset.patch)}
        >
          {preset.name}
        </button>
      ))}
    </div>
  );
}

export default function TextInspector({
  layer,
  focusToken,
  onUpdateLayer,
  onPlace,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
  onToggleLock,
  onRename,
  onTextStyle,
  setTextStyles,
  textStyles = [],
  openEyedropper,
}) {
  const set = (patch) => onUpdateLayer(layer.id, patch);
  const textRef = useRef(null);
  const [styleDialog, setStyleDialog] = useState(null);
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [loadedFonts, setLoadedFonts] = useState([]);

  useEffect(() => {
    if (focusToken > 0) {
      const frame = requestAnimationFrame(() => {
        textRef.current?.focus();
        textRef.current?.select();
      });
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [focusToken]);

  // Optional auto-fit: keep the largest size that still fits the box.
  useEffect(() => {
    if (!layer.autoFit) return;
    const target = fitTextFontSize(layer);
    if (Math.abs(target - layer.fontSize) > 0.5) {
      onUpdateLayer(layer.id, { fontSize: target });
    }
  }, [layer, onUpdateLayer]);

  const currentStyle = textStyles.find((style) => {
    const keys = Object.keys(DEFAULT_TEXT_STYLE);
    return keys.every((key) => layer[key] === style[key]);
  });

  const pickFont = (name) => {
    set({ fontFamily: name });
    setLoadedFonts((prev) => (prev.includes(name) ? prev : [...prev, name]));
    loadFont(name).catch(() => {});
  };

  return (
    <div className="inspector-body">
      <Section title="Text">
        <textarea
          ref={textRef}
          className="textarea"
          rows={3}
          value={layer.text}
          placeholder="Enter a headline…"
          onChange={(event) => set({ text: event.target.value })}
        />
        <p className="section-hint">
          Tip: double-click the headline on the canvas to edit it in place.
        </p>
      </Section>

      <Section
        title="Text Style"
        action={
          <button
            type="button"
            className="icon-btn"
            title="Styles — save, edit, export or import"
            aria-label="Styles"
            onClick={() =>
              setStyleDialog({
                layer,
                styles: textStyles,
                onSave: onTextStyle,
                setStyles: setTextStyles,
                editingStyleId: null,
              })
            }
          >
            <Star size={14} />
          </button>
        }
      >
        <label className="select-field">
          <select
            className="select"
            value={currentStyle?.id || ''}
            onChange={(event) => {
              const style = textStyles.find((item) => item.id === event.target.value);
              if (style) onTextStyle(style);
            }}
          >
            <option value="">— No style —</option>
            {textStyles.map((style) => (
              <option key={style.id} value={style.id}>
                {style.name}
              </option>
            ))}
          </select>
        </label>
      </Section>

      <Section
        title="Font"
        action={
          <label className="inline-switch" title="Automatically fit text to its box">
            <span>Auto-fit</span>
            <Switch
              checked={layer.autoFit}
              onChange={(value) => set({ autoFit: value })}
              label="Auto-fit text"
            />
          </label>
        }
      >
        <div className="font-row">
          <select
            className="select"
            value={layer.fontFamily}
            onChange={(event) => pickFont(event.target.value)}
          >
            {(() => {
              const names = [
                layer.fontFamily,
                ...FONTS.map((font) => font.name),
                ...getLoadedFonts(),
                ...(loadedFonts || []),
              ].filter(Boolean);
              return [...new Set(names)].map((name) => (
                <option key={name} value={name} style={{ fontFamily: `"${name}", sans-serif` }}>
                  {name}
                </option>
              ));
            })()}
          </select>
          <button
            type="button"
            className="icon-btn font-library-btn"
            title="Load Google Fonts"
            aria-label="Load Google Fonts"
            onClick={() => setFontModalOpen(true)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7V4h16v3" />
              <path d="M9 20h6" />
              <path d="M12 4v16" />
            </svg>
          </button>
        </div>

        <div className="grid-2">
          <NumberField
            label="Size"
            value={layer.fontSize}
            min={8}
            max={400}
            onChange={(value) => set({ fontSize: Math.round(value) })}
            suffix="px"
          />
          <label className="select-field compact">
            <select
              className="select"
              value={layer.fontWeight}
              onChange={(event) => set({ fontWeight: Number(event.target.value) })}
            >
              {FONT_WEIGHTS.map((weight) => (
                <option key={weight} value={weight}>
                  {weight}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm fit-text-btn"
          onClick={() => set({ fontSize: fitTextFontSize(layer), autoFit: false })}
          title="Grow or shrink the text so it exactly fills the box"
        >
          <Expand size={13} /> Fit to box
        </button>

        <div className="style-row">
          <button
            type="button"
            className={`fmt-btn ${layer.fontWeight >= 700 ? 'active' : ''}`}
            title="Bold"
            onClick={() => set({ fontWeight: layer.fontWeight >= 700 ? 400 : 900 })}
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            className={`fmt-btn ${layer.italic ? 'active' : ''}`}
            title="Italic"
            onClick={() => set({ italic: !layer.italic })}
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            className={`fmt-btn ${layer.uppercase ? 'active' : ''}`}
            title="Uppercase"
            onClick={() => set({ uppercase: !layer.uppercase })}
          >
            <CaseUpper size={15} />
          </button>
          <Segmented
            className="align-segment"
            options={ALIGN_OPTIONS}
            value={layer.align}
            onChange={(value) => set({ align: value })}
          />
        </div>

        <div className="control vertical-align-control">
          <span className="control-label">Vertical alignment</span>
          <Segmented
            options={VERTICAL_ALIGN_OPTIONS}
            value={layer.verticalAlign || 'middle'}
            onChange={(value) => set({ verticalAlign: value })}
          />
        </div>
      </Section>

      <Section title="Color & spacing">
        <ColorField
          label="Text color"
          value={layer.color}
          onChange={(value) => set({ color: value })}
          onEyedropper={() => openEyedropper?.((hex) => set({ color: hex }), 'Text color')}
        />
        <div className="grid-2">
          <Slider
            label="Line height"
            value={layer.lineHeight}
            min={0.7}
            max={2}
            step={0.01}
            format={(value) => value.toFixed(2)}
            onChange={(value) => set({ lineHeight: value })}
          />
          <Slider
            label="Tracking"
            value={layer.letterSpacing}
            min={-10}
            max={40}
            step={0.5}
            format={(value) => `${value > 0 ? '+' : ''}${value}`}
            onChange={(value) => set({ letterSpacing: value })}
          />
        </div>
      </Section>

      <Section
        title="Text background"
        action={
          <Switch
            checked={layer.bgEnabled}
            onChange={(value) => set({ bgEnabled: value })}
            label="Text background"
          />
        }
      >
        {layer.bgEnabled ? (
          <>
            <ColorField
              label="Color"
              value={layer.bgColor}
              onChange={(value) => set({ bgColor: value })}
              onEyedropper={() =>
                openEyedropper?.((hex) => set({ bgColor: hex }), 'Background color')
              }
            />
            <Slider
              label="Opacity"
              value={Math.round(layer.bgOpacity * 100)}
              min={0}
              max={100}
              suffix="%"
              onChange={(value) => set({ bgOpacity: value / 100 })}
            />
            <div className="grid-2">
              <NumberField
                label="Padding"
                value={layer.bgPadding}
                min={0}
                max={200}
                onChange={(value) => set({ bgPadding: value })}
                suffix="px"
              />
              <NumberField
                label="Radius"
                value={layer.bgRadius}
                min={0}
                max={200}
                onChange={(value) => set({ bgRadius: value })}
                suffix="px"
              />
            </div>
          </>
        ) : null}
      </Section>

      <Section
        title="Outline"
        action={
          <Switch
            checked={layer.strokeEnabled}
            onChange={(value) => set({ strokeEnabled: value })}
            label="Text outline"
          />
        }
      >
        <PresetRow
          presets={STROKE_PRESETS}
          active={(preset) =>
            !preset.patch.strokeEnabled
              ? !layer.strokeEnabled
              : layer.strokeEnabled &&
                preset.patch.strokeColor === layer.strokeColor &&
                preset.patch.strokeWidth === layer.strokeWidth
          }
          onApply={(patch) => set(patch)}
        />
        {layer.strokeEnabled ? (
          <>
            <ColorField
              label="Color"
              value={layer.strokeColor}
              onChange={(value) => set({ strokeColor: value })}
              onEyedropper={() =>
                openEyedropper?.((hex) => set({ strokeColor: hex }), 'Outline color')
              }
            />
            <Slider
              label="Width"
              value={layer.strokeWidth}
              min={0}
              max={20}
              step={0.5}
              suffix="px"
              onChange={(value) => set({ strokeWidth: value })}
            />
          </>
        ) : null}
      </Section>

      <Section
        title="Shadow"
        action={
          <Switch
            checked={layer.shadowEnabled}
            onChange={(value) => set({ shadowEnabled: value })}
            label="Text shadow"
          />
        }
      >
        <PresetRow
          presets={SHADOW_PRESETS}
          active={(preset) =>
            !preset.patch.shadowEnabled
              ? !layer.shadowEnabled
              : layer.shadowEnabled &&
                preset.patch.shadowColor === layer.shadowColor &&
                preset.patch.shadowBlur === layer.shadowBlur &&
                preset.patch.shadowX === layer.shadowX &&
                preset.patch.shadowY === layer.shadowY
          }
          onApply={(patch) => set(patch)}
        />
        {layer.shadowEnabled ? (
          <>
            <ColorField
              label="Color"
              value={layer.shadowColor}
              onChange={(value) => set({ shadowColor: value })}
              onEyedropper={() =>
                openEyedropper?.((hex) => set({ shadowColor: hex }), 'Shadow color')
              }
            />
            <Slider
              label="Strength"
              value={Math.round(layer.shadowOpacity * 100)}
              min={0}
              max={100}
              suffix="%"
              onChange={(value) => set({ shadowOpacity: value / 100 })}
            />
            <Slider
              label="Blur"
              value={layer.shadowBlur}
              min={0}
              max={100}
              suffix="px"
              onChange={(value) => set({ shadowBlur: value })}
            />
            <div className="grid-2">
              <NumberField
                label="X"
                value={layer.shadowX}
                min={-100}
                max={100}
                onChange={(value) => set({ shadowX: value })}
              />
              <NumberField
                label="Y"
                value={layer.shadowY}
                min={-100}
                max={100}
                onChange={(value) => set({ shadowY: value })}
              />
            </div>
          </>
        ) : null}
      </Section>

      <LayerControls
        layer={layer}
        onUpdateLayer={onUpdateLayer}
        onPlace={onPlace}
        onBringToFront={onBringToFront}
        onSendToBack={onSendToBack}
        onToggleLock={onToggleLock}
        onRename={onRename}
      />

      <div className="inspector-foot-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onDuplicate}>
          <Copy size={13} /> Duplicate
        </button>
        <button type="button" className="btn btn-ghost-danger btn-sm" onClick={onDelete}>
          <Trash2 size={13} /> Delete
        </button>
      </div>

      {styleDialog ? (
        <TextStyleDialog
          currentStyle={styleDialog.layer}
          onSave={styleDialog.onSave}
          onClose={() => setStyleDialog(null)}
          onApply={(style) => {
            onTextStyle(style);
            setStyleDialog(null);
          }}
          styles={textStyles}
          setStyles={styleDialog.setStyles || setTextStyles}
          editingStyleId={styleDialog.editingStyleId}
        />
      ) : null}

      <FontLoaderModal
        isOpen={fontModalOpen}
        currentFont={layer.fontFamily}
        onClose={() => setFontModalOpen(false)}
        onSelectFont={({ name }) => {
          set({ fontFamily: name });
          setLoadedFonts((prev) => (prev.includes(name) ? prev : [...prev, name]));
        }}
      />
    </div>
  );
}
