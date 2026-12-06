import { BringToFront, Lock, LockOpen, SendToBack } from 'lucide-react';
import { layerLabel } from '../../lib/editor';
import { NumberField, Section, Slider } from '../ui';
import { PLACEMENTS } from './options';

export default function LayerControls({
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
