import { useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

/* eslint-disable react-refresh/only-export-components */

export const HOTKEY_GROUPS = [
  {
    title: 'Editing',
    items: [
      ['Ctrl Z', 'Undo'],
      ['Ctrl Shift Z / Ctrl Y', 'Redo'],
      ['Ctrl C', 'Copy selected layers'],
      ['Ctrl V', 'Paste layers or a clipboard image'],
      ['Ctrl D', 'Duplicate'],
      ['Alt-drag', 'Duplicate while dragging'],
      ['Delete / Backspace', 'Delete selection'],
      ['Escape', 'Clear selection'],
      ['Arrow keys', 'Nudge by 1 px (Shift = 10 px)'],
    ],
  },
  {
    title: 'Selection & arrange',
    items: [
      ['Shift-click', 'Add or remove from selection'],
      ['Ctrl A', 'Select all visible layers'],
      ['Ctrl G', 'Group selection'],
      ['Ctrl Shift G', 'Ungroup selection'],
      ['Shift-resize', 'Keep proportions'],
      ['Shift-rotate', 'Snap to 15° steps'],
    ],
  },
  {
    title: 'Projects & templates',
    items: [
      ['Ctrl Shift P', 'Open Projects library'],
      ['Ctrl Shift S', 'Save project file (.json)'],
      ['Ctrl O', 'Open project file (.json)'],
    ],
  },
  {
    title: 'View & tools',
    items: [
      ['?', 'Show this shortcut list'],
      ['P', 'Toggle YouTube preview'],
      ['C', 'Open CTR check'],
      ['I', 'Eyedropper for the active target'],
      ['Ctrl + / Ctrl -', 'Zoom in and out'],
      ['Ctrl 0', 'Reset zoom'],
      ['Ctrl S', 'Export image'],
    ],
  },
];

export default function HotkeysDialog({ onClose }) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="hotkeys-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">
              <Keyboard size={12} /> Help
            </span>
            <h2>Keyboard shortcuts</h2>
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

        <div className="hotkeys-body">
          {HOTKEY_GROUPS.map((group) => (
            <section key={group.title} className="hotkeys-group">
              <h3>{group.title}</h3>
              <dl>
                {group.items.map(([keys, label]) => (
                  <div key={keys} className="hotkey-row">
                    <dt>
                      {keys.split(' / ').map((part) => (
                        <kbd key={part}>{part}</kbd>
                      ))}
                    </dt>
                    <dd>{label}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
