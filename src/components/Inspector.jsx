import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  Bold,
  BringToFront,
  CaseUpper,
  Copy,
  Crop,
  Dices,
  Expand,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Image as ImageIcon,
  Italic,
  Layers,
  Lock,
  LockOpen,
  Maximize2,
  MoveHorizontal,
  MoveVertical,
  RotateCcw,
  Save,
  SendToBack,
  Star,
  Trash2,
  Type,
  Ungroup,
} from 'lucide-react';
import {
  DEFAULT_FILTERS,
  FONTS,
  FONT_WEIGHTS,
  GRADIENT_PRESETS,
  SOLID_PRESETS,
  isCropped,
  layerLabel,
  DEFAULT_TEXT_STYLE,
} from '../lib/editor';
import { ColorField, NumberField, Section, Segmented, Slider, Switch } from './ui';
import TextStyleDialog from './TextStyleDialog';
import FontLoaderModal, { getLoadedFonts } from './FontLoader';

const ALIGN_OPTIONS = [
  { value: 'left', icon: <AlignLeft size={14} />, title: 'Align left' },
  { value: 'center', icon: <AlignCenter size={14} />, title: 'Align center' },
  { value: 'right', icon: <AlignRight size={14} />, title: 'Align right' },
];

const PLACEMENTS = [
  { value: 'left', icon: <AlignStartVertical size={14} />, title: 'Align left' },
  { value: 'hcenter', icon: <AlignCenterVertical size={14} />, title: 'Center horizontally' },
  { value: 'right', icon: <AlignEndVertical size={14} />, title: 'Align right' },
  { value: 'top', icon: <AlignStartHorizontal size={14} />, title: 'Align top' },
  { value: 'vcenter', icon: <AlignCenterHorizontal size={14} />, title: 'Center vertically' },
  { value: 'bottom', icon: <AlignEndHorizontal size={14} />, title: 'Align bottom' },
];

function InspectorHead({ icon, title, subtitle, onDuplicate, onDelete }) {
  return (
    <div className="inspector-head">
      <div className="inspector-title">
        <span className="type-chip">{icon}</span>
        <div className="inspector-title-text">
          <h2>{title}</h2>
          <span>{subtitle}</span>
        </div>
      </div>
      {onDuplicate || onDelete ? (
        <div className="head-actions">
          {onDuplicate ? (
            <button type="button" className="icon-btn" title="Duplicate · Ctrl D" onClick={onDuplicate}>
              <Copy size={14} />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              className="icon-btn danger"
              title="Delete · Del"
              onClick={onDelete}
            >
              <Trash2 size={14} />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LayerControls({
  layer,
  onUpdateLayer,
  onPlace,
  onBringToFront,
  onSendToBack,
  onToggleLock,
  onRename,
}) {
  const set = (patch) => onUpdateLayer(layer.id, patch);

  return (
    <Section
      title="Layer"
      action={
        <button
          type="button"
          className={`icon-btn ${layer.locked ? 'active' : ''}`}
          title={layer.locked ? 'Unlock layer' : 'Lock layer'}
          aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
          onClick={() => onToggleLock(layer.id)}
        >
          {layer.locked ? <Lock size={13} /> : <LockOpen size={13} />}
        </button>
      }
    >
      <label className="rename-field">
        <span className="control-label">Name</span>
        <input
          className="text-input"
          value={layer.customName || ''}
          placeholder={layerLabel(layer)}
          maxLength={80}
          onChange={(event) => onRename(layer.id, event.target.value)}
          onBlur={(event) => onRename(layer.id, event.target.value)}
        />
      </label>
      <Slider
        label="Opacity"
        value={Math.round(layer.opacity * 100)}
        min={0}
        max={100}
        suffix="%"
        onChange={(value) => set({ opacity: value / 100 })}
      />

      <div className="grid-2">
        <NumberField
          label="X"
          value={layer.x}
          disabled={layer.locked}
          onChange={(value) => set({ x: value })}
        />
        <NumberField
          label="Y"
          value={layer.y}
          disabled={layer.locked}
          onChange={(value) => set({ y: value })}
        />
        <NumberField
          label="W"
          value={layer.w}
          min={24}
          disabled={layer.locked}
          onChange={(value) => set({ w: value })}
        />
        <NumberField
          label="H"
          value={layer.h}
          min={24}
          disabled={layer.locked}
          onChange={(value) => set({ h: value })}
        />
      </div>

      <Slider
        label="Rotation"
        value={layer.rotation}
        min={-180}
        max={180}
        step={1}
        suffix="°"
        disabled={layer.locked}
        onChange={(value) => set({ rotation: value })}
      />

      <div className="align-grid" role="group" aria-label="Layer alignment">
        {PLACEMENTS.map((placement) => (
          <button
            key={placement.value}
            type="button"
            className="align-btn"
            title={placement.title}
            disabled={layer.locked}
            onClick={() => onPlace(layer.id, placement.value)}
          >
            {placement.icon}
          </button>
        ))}
      </div>

      <div className="grid-2">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onSendToBack(layer.id)}
        >
          <SendToBack size={13} /> Send back
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onBringToFront(layer.id)}
        >
          <BringToFront size={13} /> Bring front
        </button>
      </div>
    </Section>
  );
}

function TextInspector({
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

  const currentStyle = textStyles.find((s) => {
    const keys = Object.keys(DEFAULT_TEXT_STYLE);
    return keys.every((k) => layer[k] === s[k]);
  });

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
      </Section>

      <Section
        title="Text Style"
        action={
          <button
            type="button"
            className="icon-btn"
            title="Save as style"
            aria-label="Save as style"
            onClick={() => setStyleDialog({ layer, styles: textStyles, onSave: onTextStyle, setStyles: setTextStyles, editingStyleId: null })}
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
              const style = textStyles.find((s) => s.id === event.target.value);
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

      <Section title="Font">
        <div className="font-row">
          <select
            className="select"
            value={layer.fontFamily}
            onChange={(event) => set({ fontFamily: event.target.value })}
          >
            {(() => {
              const names = [
                layer.fontFamily,
                ...FONTS.map((f) => f.name),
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
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7V4h16v3" /><path d="M9 20h6" /><path d="M12 4v16" /></svg>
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
      </Section>

      <Section title="Color & spacing">
        <ColorField label="Text color" value={layer.color} onChange={(value) => set({ color: value })} onEyedropper={() => openEyedropper?.((hex) => set({ color: hex }), 'Text color')} />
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
            <ColorField label="Color" value={layer.bgColor} onChange={(value) => set({ bgColor: value })} onEyedropper={() => openEyedropper?.((hex) => set({ bgColor: hex }), 'Background color')} />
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
        {layer.strokeEnabled ? (
          <>
            <ColorField label="Color" value={layer.strokeColor} onChange={(value) => set({ strokeColor: value })} onEyedropper={() => openEyedropper?.((hex) => set({ strokeColor: hex }), 'Outline color')} />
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
        {layer.shadowEnabled ? (
          <>
            <ColorField label="Color" value={layer.shadowColor} onChange={(value) => set({ shadowColor: value })} onEyedropper={() => openEyedropper?.((hex) => set({ shadowColor: hex }), 'Shadow color')} />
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
              <NumberField label="X" value={layer.shadowX} min={-100} max={100} onChange={(value) => set({ shadowX: value })} />
              <NumberField label="Y" value={layer.shadowY} min={-100} max={100} onChange={(value) => set({ shadowY: value })} />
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

function ImageInspector({
  layer,
  onUpdateLayer,
  onPlace,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
  onMakeBackground,
  onFillCanvas,
  onStartCrop,
  onToggleLock,
  onRename,
}) {
  const set = (patch) => onUpdateLayer(layer.id, patch);
  const setFilter = (key, value) => set({ filters: { ...layer.filters, [key]: value } });
  const filtersChanged = Object.keys(DEFAULT_FILTERS).some(
    (key) => layer.filters[key] !== DEFAULT_FILTERS[key]
  );

  return (
    <div className="inspector-body">
      <Section title="On canvas">
        <button
          type="button"
          className="btn btn-secondary feature-btn"
          disabled={layer.locked}
          title={layer.locked ? 'Unlock the layer to change its frame' : undefined}
          onClick={() => onMakeBackground(layer.id)}
        >
          <Maximize2 size={15} />
          <span>
            <b>Set as background</b>
            <small>Stretch to fill the canvas and send it to the back</small>
          </span>
        </button>
        <button
          type="button"
          className="btn btn-secondary feature-btn"
          disabled={layer.locked}
          title={layer.locked ? 'Unlock the layer to change its frame' : undefined}
          onClick={() => onFillCanvas(layer.id)}
        >
          <Expand size={15} />
          <span>
            <b>Fill canvas</b>
            <small>Resize the frame to 1280 × 720 in place</small>
          </span>
        </button>
        <div className="meta-row">
          <span>
            {Math.round(layer.naturalW)} × {Math.round(layer.naturalH)} px
          </span>
          <span className="dot-sep" />
          <span>{isCropped(layer) ? 'Cropped' : 'Full image'}</span>
          <span className="dot-sep" />
          <span>{layer.name}</span>
        </div>
      </Section>

      <Section title="Framing">
        <button
          type="button"
          className="btn btn-secondary feature-btn"
          disabled={layer.locked}
          title={layer.locked ? 'Unlock the layer to crop it' : undefined}
          onClick={() => onStartCrop(layer.id)}
        >
          <Crop size={15} />
          <span>
            <b>Crop image</b>
            <small>Trim the photo and lock an aspect ratio</small>
          </span>
        </button>
        <Segmented
          value={layer.fit}
          onChange={(value) => set({ fit: value })}
          options={[
            { value: 'cover', label: 'Fill' },
            { value: 'contain', label: 'Fit' },
            { value: 'fill', label: 'Stretch' },
          ]}
        />
        <Slider
          label="Corner radius"
          value={layer.radius}
          min={0}
          max={160}
          suffix="px"
          onChange={(value) => set({ radius: value })}
        />
        <div className="flip-row">
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${layer.flipH ? 'active' : ''}`}
            onClick={() => set({ flipH: !layer.flipH })}
          >
            <FlipHorizontal2 size={14} /> Flip X
          </button>
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${layer.flipV ? 'active' : ''}`}
            onClick={() => set({ flipV: !layer.flipV })}
          >
            <FlipVertical2 size={14} /> Flip Y
          </button>
        </div>
      </Section>

      <Section
        title="Filters"
        action={
          <button
            type="button"
            className="icon-btn"
            title="Reset filters"
            disabled={!filtersChanged}
            onClick={() => set({ filters: { ...DEFAULT_FILTERS } })}
          >
            <RotateCcw size={13} />
          </button>
        }
      >
        <Slider label="Brightness" value={layer.filters.brightness} min={0} max={200} suffix="%" onChange={(value) => setFilter('brightness', value)} />
        <Slider label="Contrast" value={layer.filters.contrast} min={0} max={200} suffix="%" onChange={(value) => setFilter('contrast', value)} />
        <Slider label="Saturation" value={layer.filters.saturation} min={0} max={200} suffix="%" onChange={(value) => setFilter('saturation', value)} />
        <Slider label="Hue" value={layer.filters.hue} min={-180} max={180} suffix="°" onChange={(value) => setFilter('hue', value)} />
        <Slider label="Blur" value={layer.filters.blur} min={0} max={40} suffix="px" onChange={(value) => setFilter('blur', value)} />
        <Slider label="Black & white" value={layer.filters.grayscale} min={0} max={100} suffix="%" onChange={(value) => setFilter('grayscale', value)} />
        <Slider label="Sepia" value={layer.filters.sepia} min={0} max={100} suffix="%" onChange={(value) => setFilter('sepia', value)} />
      </Section>

      <Section title="Darken">
        <ColorField
          label="Color"
          value={layer.overlayColor}
          onChange={(value) => set({ overlayColor: value })}
        />
        <Slider
          label="Strength"
          value={Math.round(layer.overlayOpacity * 100)}
          min={0}
          max={100}
          suffix="%"
          onChange={(value) => set({ overlayOpacity: value / 100 })}
        />
        <p className="section-hint">Helps text stay readable over a busy background.</p>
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
    </div>
  );
}

function MultiInspector({ layers, onAlign, onDistribute, onGroup, onUngroup, onDelete }) {
  const groupIds = layers.map((layer) => layer.groupId).filter(Boolean);
  const grouped = groupIds.length === layers.length && new Set(groupIds).size === 1;

  return (
    <div className="inspector-body">
      <Section title="Selection">
        <div className="multi-summary">
          <span className="multi-count">{layers.length}</span>
          <span>layers selected</span>
          <span className="dot-sep" />
          <span>Shift-click to add or remove</span>
        </div>
        <div className="align-grid" role="group" aria-label="Align selected layers">
          {PLACEMENTS.map((placement) => (
            <button
              key={placement.value}
              type="button"
              className="align-btn"
              title={placement.title}
              onClick={() => onAlign(placement.value)}
            >
              {placement.icon}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onDistribute('x')}>
            <MoveHorizontal size={13} /> Distribute H
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onDistribute('y')}>
            <MoveVertical size={13} /> Distribute V
          </button>
        </div>
      </Section>

      <Section title="Group">
        <button
          type="button"
          className="btn btn-secondary feature-btn"
          onClick={grouped ? onUngroup : onGroup}
        >
          {grouped ? <Ungroup size={15} /> : <Group size={15} />}
          <span>
            <b>{grouped ? 'Ungroup selection' : 'Group selection'}</b>
            <small>
              {grouped
                ? 'Keep the layers together but edit them individually'
                : 'Select and move these layers as one unit'}
            </small>
          </span>
        </button>
        <p className="section-hint">
          A group is selected with one click and dragged as a single stack. Ungroup to edit each
          layer independently.
        </p>
      </Section>

      <div className="inspector-foot-actions">
        <button type="button" className="btn btn-ghost-danger btn-sm" onClick={onDelete}>
          <Trash2 size={13} /> Delete selection
        </button>
      </div>
    </div>
  );
}

function CanvasInspector({ background, onUpdateBackground, onClear, layersCount, openEyedropper }) {
  const [confirmClear, setConfirmClear] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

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
              <ColorField label="From" value={background.from} onChange={(value) => update({ from: value })} onEyedropper={() => openEyedropper?.((hex) => update({ from: hex }), 'Gradient from')} />
              <ColorField label="To" value={background.to} onChange={(value) => update({ to: value })} onEyedropper={() => openEyedropper?.((hex) => update({ to: hex }), 'Gradient to')} />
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
            onEyedropper={() => openEyedropper?.((hex) => update({ color: hex, type: 'solid' }), 'Background color')}
          />
        )}
      </Section>

      <Section
        title={gradient ? 'Gradient presets' : 'Palette'}
        action={
          gradient ? (
            <button type="button" className="icon-btn" title="Random gradient" onClick={randomGradient}>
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
                style={{ background: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})` }}
                onClick={() =>
                  update({ type: 'gradient', from: preset.from, to: preset.to, angle: preset.angle })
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

      <div className="canvas-tip">
        <ImageIcon size={15} />
        <div>
          <b>A background image is just a layer</b>
          <span>Upload an image, then click “Set as background”. You can move, crop and filter it like any other layer.</span>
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

export default function Inspector({
  layers,
  activeId,
  background,
  focusToken,
  onUpdateLayer,
  onUpdateBackground,
  onPlace,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
  onMakeBackground,
  onFillCanvas,
  onStartCrop,
  onClearCanvas,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onToggleLock,
  onRename,
  onTextStyle,
  setTextStyles,
  textStyles,
  layersCount,
  openEyedropper,
}) {
  const scrollRef = useRef(null);
  const layer = layers.length === 1 ? layers[0] : null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [activeId, layers.length]);

  return (
    <aside className="panel inspector">
      {layers.length > 1 ? (
        <>
          <InspectorHead
            icon={<Layers size={14} />}
            title="Multiple layers"
            subtitle={`${layers.length} selected · align, group or edit together`}
            onDelete={onDelete}
          />
          <div className="inspector-scroll" ref={scrollRef}>
            <MultiInspector
              layers={layers}
              onAlign={onAlign}
              onDistribute={onDistribute}
              onGroup={onGroup}
              onUngroup={onUngroup}
              onDelete={onDelete}
            />
          </div>
        </>
      ) : layer ? (
        <>
          <InspectorHead
            icon={layer.type === 'text' ? <Type size={14} /> : <ImageIcon size={14} />}
            title={layer.type === 'text' ? 'Text' : 'Image'}
            subtitle={
              layer.type === 'text'
                ? `${layer.fontFamily} · ${Math.round(layer.fontSize)} px`
                : `${Math.round(layer.w)} × ${Math.round(layer.h)} px`
            }
            onDuplicate={onDuplicate}
            onDelete={onDelete}
          />
          <div className="inspector-scroll" ref={scrollRef}>
            {layer.type === 'text' ? (
              <TextInspector
                layer={layer}
                focusToken={focusToken}
                onUpdateLayer={onUpdateLayer}
                onPlace={onPlace}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onBringToFront={onBringToFront}
                onSendToBack={onSendToBack}
                onToggleLock={onToggleLock}
                onRename={onRename}
                onTextStyle={onTextStyle}
                setTextStyles={setTextStyles}
                textStyles={textStyles}
                openEyedropper={openEyedropper}
              />
            ) : (
              <ImageInspector
                layer={layer}
                onUpdateLayer={onUpdateLayer}
                onPlace={onPlace}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                onBringToFront={onBringToFront}
                onSendToBack={onSendToBack}
                onMakeBackground={onMakeBackground}
                onFillCanvas={onFillCanvas}
                onStartCrop={onStartCrop}
                onToggleLock={onToggleLock}
                onRename={onRename}
              />
            )}
          </div>
        </>
      ) : (
        <>
          <InspectorHead
            icon={<span className="gradient-dot" style={{ background: background.type === 'gradient' ? `linear-gradient(135deg, ${background.from}, ${background.to})` : background.color }} />}
            title="Canvas"
            subtitle="Background & composition"
          />
          <div className="inspector-scroll" ref={scrollRef}>
            <CanvasInspector
              background={background}
              onUpdateBackground={onUpdateBackground}
              onClear={onClearCanvas}
              layersCount={layersCount}
              openEyedropper={openEyedropper}
            />
          </div>
        </>
      )}
    </aside>
  );
}
