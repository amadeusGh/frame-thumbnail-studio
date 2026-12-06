import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  Folder,
  ImagePlus,
  Layers,
  Lock,
  LockOpen,
  Shapes,
  Type,
} from 'lucide-react';
import { backgroundCss, layerLabel } from '../lib/editor';

function groupLabel(members) {
  const named = members.map((layer) => (layer.customName || '').trim()).filter(Boolean);
  return named[0] || `Group · ${members.length} layers`;
}

export default function LayersPanel({
  layers,
  background,
  selectedIds,
  activeId,
  onSelect,
  onToggleVisibility,
  onToggleLock,
  onRename,
  onMove,
  onReorder,
  onAddText,
  onAddImage,
  onOpenStickers,
}) {
  const ordered = [...layers].reverse();
  const [renamingId, setRenamingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState([]);
  const [draggingId, setDraggingId] = useState(null);
  const [dropTargetId, setDropTargetId] = useState(null);
  const cancelRef = useRef(false);
  const listRef = useRef(null);

  const startRename = (layer) => {
    cancelRef.current = false;
    setRenamingId(layer.id);
    setDraft(layerLabel(layer));
  };

  const commitRename = (id) => {
    if (cancelRef.current) {
      cancelRef.current = false;
      setRenamingId(null);
      return;
    }
    onRename(id, draft);
    setRenamingId(null);
  };

  const cancelRename = () => {
    cancelRef.current = true;
    setRenamingId(null);
  };

  const toggleGroup = (groupId) => {
    setCollapsedGroups((current) =>
      current.includes(groupId) ? current.filter((id) => id !== groupId) : [...current, groupId],
    );
  };

  const focusSibling = (event, direction) => {
    const rows = Array.from(listRef.current?.querySelectorAll('.layer-main') || []);
    const index = rows.indexOf(event.currentTarget);
    if (index < 0) return false;
    const next = rows[index + direction];
    if (next) {
      event.preventDefault();
      next.focus();
      return true;
    }
    return false;
  };

  // Build display items: top layer first, groups collapsed into a single block.
  const display = [];
  const seenGroups = new Set();
  for (const layer of ordered) {
    if (layer.groupId) {
      if (seenGroups.has(layer.groupId)) continue;
      seenGroups.add(layer.groupId);
      display.push({
        kind: 'group',
        id: layer.groupId,
        members: ordered.filter((item) => item.groupId === layer.groupId),
      });
    } else {
      display.push({ kind: 'layer', id: layer.id, layer });
    }
  }

  const renderRow = (layer, nested = false) => {
    const index = layers.findIndex((item) => item.id === layer.id);
    const isTop = index === layers.length - 1;
    const isBottom = index === 0;
    const selected = selectedIds.includes(layer.id);
    const renaming = renamingId === layer.id;
    return (
      <div
        key={layer.id}
        className={`layer-row ${nested ? 'is-nested' : ''} ${selected ? 'selected' : ''} ${
          activeId === layer.id ? 'active' : ''
        } ${layer.hidden ? 'is-hidden' : ''} ${layer.locked ? 'is-locked' : ''} ${
          draggingId === layer.id ? 'is-dragging' : ''
        } ${dropTargetId === layer.id && draggingId !== layer.id ? 'is-drop-target' : ''}`}
        draggable={!renaming}
        onDragStart={(event) => {
          setDraggingId(layer.id);
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', layer.id);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDropTargetId(null);
        }}
        onDragOver={(event) => {
          if (!draggingId || draggingId === layer.id) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'move';
          setDropTargetId(layer.id);
        }}
        onDragLeave={() => setDropTargetId((current) => (current === layer.id ? null : current))}
        onDrop={(event) => {
          event.preventDefault();
          const sourceId = event.dataTransfer.getData('text/plain') || draggingId;
          if (sourceId && sourceId !== layer.id) onReorder?.(sourceId, layer.id);
          setDraggingId(null);
          setDropTargetId(null);
        }}
      >
        <button
          type="button"
          className="icon-btn eye-btn"
          title={layer.hidden ? 'Show layer' : 'Hide layer'}
          onClick={() => onToggleVisibility(layer.id)}
        >
          {layer.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
        </button>

        <div
          className="layer-main"
          role="button"
          tabIndex={0}
          title="Shift-click to select multiple · Double-click to rename"
          onClick={(event) => {
            if (renaming) return;
            onSelect(layer.id, {
              toggle: event.shiftKey || event.metaKey || event.ctrlKey,
            });
          }}
          onDoubleClick={() => startRename(layer)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && focusSibling(event, 1)) return;
            if (event.key === 'ArrowUp' && focusSibling(event, -1)) return;
            if (event.key === 'Home' || event.key === 'End') {
              const rows = Array.from(listRef.current?.querySelectorAll('.layer-main') || []);
              event.preventDefault();
              rows[event.key === 'Home' ? 0 : rows.length - 1]?.focus();
              return;
            }
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect(layer.id, { toggle: event.shiftKey });
            }
          }}
        >
          {layer.type === 'text' ? (
            <span
              className="layer-thumb text-thumb"
              style={{ fontFamily: `"${layer.fontFamily}", sans-serif` }}
            >
              Aa
            </span>
          ) : (
            <span className="layer-thumb image-thumb">
              <img src={layer.src} alt="" draggable={false} />
            </span>
          )}
          <span className="layer-meta">
            {renaming ? (
              <input
                className="layer-rename"
                value={draft}
                autoFocus
                maxLength={80}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => commitRename(layer.id)}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === 'Enter') commitRename(layer.id);
                  if (event.key === 'Escape') cancelRename();
                }}
              />
            ) : (
              <span className="layer-name">{layerLabel(layer)}</span>
            )}
            <span className="layer-kind">
              {layer.type === 'text' ? 'Text' : 'Image'}
              {layer.groupId ? ' · Group' : ''}
            </span>
          </span>
        </div>

        <button
          type="button"
          className={`icon-btn lock-btn ${layer.locked ? 'active' : ''}`}
          title={layer.locked ? 'Unlock layer' : 'Lock layer'}
          aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
          onClick={() => onToggleLock(layer.id)}
        >
          {layer.locked ? <Lock size={12} /> : <LockOpen size={12} />}
        </button>

        <div className="layer-order">
          <button
            type="button"
            className="icon-btn"
            title="Move up"
            disabled={isTop}
            onClick={() => onMove(layer.id, 1)}
          >
            <ChevronUp size={13} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Move down"
            disabled={isBottom}
            onClick={() => onMove(layer.id, -1)}
          >
            <ChevronDown size={13} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <aside className="panel layers-panel">
      <div className="panel-head">
        <div className="panel-title">
          <Layers size={14} />
          <span>Layers</span>
          <span className="count-badge">{layers.length}</span>
          {selectedIds.length > 1 ? (
            <span className="multi-badge">{selectedIds.length} selected</span>
          ) : null}
        </div>
      </div>

      <div className="add-row">
        <button type="button" className="btn btn-secondary add-btn" onClick={onAddText}>
          <Type size={14} /> Text
        </button>
        <button type="button" className="btn btn-secondary add-btn" onClick={onAddImage}>
          <ImagePlus size={14} /> Image
        </button>
      </div>
      <button type="button" className="sticker-open-btn" onClick={onOpenStickers}>
        <Shapes size={14} />
        Open sticker library
        <span>12 presets</span>
      </button>

      <div className="layers-list" ref={listRef}>
        {display.length === 0 ? (
          <div className="layers-empty">
            <span className="layers-empty-icon">
              <Layers size={17} />
            </span>
            <p>Nothing here yet</p>
            <span>Add text, an image or a sticker</span>
          </div>
        ) : (
          display.map((item) => {
            if (item.kind === 'layer') return renderRow(item.layer);
            const collapsed = collapsedGroups.includes(item.id);
            const groupSelected = item.members.every((layer) => selectedIds.includes(layer.id));
            return (
              <div key={item.id} className={`layer-group ${groupSelected ? 'selected' : ''}`}>
                <div className="layer-group-head">
                  <button
                    type="button"
                    className="icon-btn group-toggle"
                    title={collapsed ? 'Expand group' : 'Collapse group'}
                    aria-expanded={!collapsed}
                    onClick={() => toggleGroup(item.id)}
                  >
                    {collapsed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  </button>
                  <button
                    type="button"
                    className="group-select"
                    onClick={() => onSelect(item.members[0].id)}
                    title="Select the whole group"
                  >
                    <Folder size={12} />
                    <span>{groupLabel(item.members)}</span>
                    <span className="group-count">{item.members.length}</span>
                  </button>
                </div>
                {collapsed ? null : (
                  <div className="layer-group-body">
                    {item.members.map((layer) => renderRow(layer, true))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="panel-foot">
        <button
          type="button"
          className={`canvas-row ${selectedIds.length === 0 ? 'selected' : ''}`}
          onClick={() => onSelect(null)}
        >
          <span
            className="canvas-thumb"
            style={{ background: backgroundCss(background) }}
            aria-hidden="true"
          >
            <span />
          </span>
          <span className="canvas-row-text">
            <span>Canvas background</span>
            <small>16:9 · 1280 × 720</small>
          </span>
        </button>
        <div className="shortcut-hint">
          <span>Drag to reorder</span>
          <span>↑ ↓ — move focus</span>
          <span>Del — delete</span>
        </div>
      </div>
    </aside>
  );
}
