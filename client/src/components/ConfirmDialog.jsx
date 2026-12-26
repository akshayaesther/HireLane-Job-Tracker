import { useState } from 'react';
import { describeError } from '../api/client.js';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import Modal from './Modal.jsx';

/**
 * "Are you sure?" before something that cannot be undone.
 * `onConfirm` does the work (returns a promise). If it fails, the dialog stays open with the reason.
 */
export default function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleConfirm() {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(describeError(err).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onCancel} busy={busy} closeOnBackdrop size="sm">
      <div className="space-y-4 px-5 py-4">
        <div className="text-stone-700">{message}</div>
        {error && <Alert>{error}</Alert>}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t border-stone-200 px-5 py-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" onClick={handleConfirm} loading={busy}>
          {busy ? 'Deleting…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
