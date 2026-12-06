import { Copy, Trash2 } from 'lucide-react';

export default function InspectorHead({ icon, title, subtitle, onDuplicate, onDelete }) {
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
            <button
              type="button"
              className="icon-btn"
              title="Duplicate · Ctrl D"
              onClick={onDuplicate}
            >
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
