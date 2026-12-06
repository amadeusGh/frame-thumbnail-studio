import { useRef } from 'react';
import {
  Copy,
  Crop,
  Expand,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Maximize2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { DEFAULT_FILTERS, isCropped } from '../../lib/editor';
import { ColorField, Section, Segmented, Slider } from '../ui';
import LayerControls from './LayerControls';

export default function ImageInspector({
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
  onReplaceImage,
}) {
  const set = (patch) => onUpdateLayer(layer.id, patch);
  const setFilter = (key, value) => set({ filters: { ...layer.filters, [key]: value } });
  const replaceRef = useRef(null);
  const filtersChanged = Object.keys(DEFAULT_FILTERS).some(
    (key) => layer.filters[key] !== DEFAULT_FILTERS[key],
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
        <button
          type="button"
          className="btn btn-secondary feature-btn"
          disabled={layer.locked}
          title="Swap the photo but keep the frame, crop, radius and filters"
          onClick={() => replaceRef.current?.click()}
        >
          <ImagePlus size={15} />
          <span>
            <b>Replace image</b>
            <small>Keep frame, crop, radius and filter settings</small>
          </span>
        </button>
        <input
          ref={replaceRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) onReplaceImage?.(layer.id, file);
          }}
        />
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
        <Slider
          label="Brightness"
          value={layer.filters.brightness}
          min={0}
          max={200}
          suffix="%"
          onChange={(value) => setFilter('brightness', value)}
        />
        <Slider
          label="Contrast"
          value={layer.filters.contrast}
          min={0}
          max={200}
          suffix="%"
          onChange={(value) => setFilter('contrast', value)}
        />
        <Slider
          label="Saturation"
          value={layer.filters.saturation}
          min={0}
          max={200}
          suffix="%"
          onChange={(value) => setFilter('saturation', value)}
        />
        <Slider
          label="Hue"
          value={layer.filters.hue}
          min={-180}
          max={180}
          suffix="°"
          onChange={(value) => setFilter('hue', value)}
        />
        <Slider
          label="Blur"
          value={layer.filters.blur}
          min={0}
          max={40}
          suffix="px"
          onChange={(value) => setFilter('blur', value)}
        />
        <Slider
          label="Black & white"
          value={layer.filters.grayscale}
          min={0}
          max={100}
          suffix="%"
          onChange={(value) => setFilter('grayscale', value)}
        />
        <Slider
          label="Sepia"
          value={layer.filters.sepia}
          min={0}
          max={100}
          suffix="%"
          onChange={(value) => setFilter('sepia', value)}
        />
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
