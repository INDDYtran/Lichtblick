import { Trash2 } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import type { ConfirmState } from '../types';

type Props = {
  confirm: ConfirmState;
  onCancel: () => void;
};

export function ConfirmDialog({ confirm, onCancel }: Props) {
  const dialogRef = useModalFocus<HTMLDivElement>('.dialog-actions .btn-ghost');

  return (
    <div className="dialog-layer" role="presentation" onClick={onCancel}>
      <div
        ref={dialogRef}
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog-icon" aria-hidden="true">
          <Trash2 size={21} />
        </div>
        <h2 id="confirm-title">{confirm.title}</h2>
        <p id="confirm-desc">{confirm.message}</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Abbrechen
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              const action = confirm.onConfirm;
              onCancel();
              action();
            }}
          >
            {confirm.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
