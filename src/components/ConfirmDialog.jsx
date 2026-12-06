import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';

export default function ConfirmDialog({
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const confirm = () => {
    onConfirm?.();
    onClose?.();
  };

  return (
    <div
      className="modal-backdrop modal-backdrop-top"
      onPointerDown={(event) => event.target === event.currentTarget && onClose?.()}
    >
      <section
        className={`confirm-dialog ${tone === 'danger' ? 'is-danger' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={dialogRef}
      >
        <header className="modal-head">
          <div>
            <span className="modal-kicker">Confirm</span>
            <h2>{title}</h2>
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
        <div className="confirm-body">
          <span className="confirm-icon" aria-hidden="true">
            <AlertTriangle size={18} />
          </span>
          <p>{message}</p>
        </div>
        <footer className="modal-foot confirm-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={confirm}
          >
            {confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  );
}
