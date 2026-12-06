import { MoveHorizontal, MoveVertical, Trash2, Ungroup, Group } from 'lucide-react';
import { Section } from '../ui';
import { PLACEMENTS } from './options';

export default function MultiInspector({
  layers,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onDelete,
}) {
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
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onDistribute('x')}
          >
            <MoveHorizontal size={13} /> Distribute H
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onDistribute('y')}
          >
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
                ? 'Remove the grouping so each layer can be edited on its own'
                : 'Select and move these layers as one unit'}
            </small>
          </span>
        </button>
        <p className="section-hint">
          Resize or rotate the selection straight on the canvas. Hold Shift while resizing to keep
          proportions.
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
