import type { Asset } from '../../types/asset';
import '../Users/DeleteConfirmModal.css';

interface DeleteAssetModalProps {
  isOpen: boolean;
  asset: Asset | null;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function DeleteAssetModal({
  isOpen,
  asset,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteAssetModalProps) {
  if (!isOpen || !asset) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content delete-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
      >
        <div className="delete-icon-wrap">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h3 className="delete-modal-title">Delete Asset</h3>
        <p className="delete-modal-desc">
          Are you sure you want to delete <strong>{asset.name}</strong> owned by <strong>{asset.owner}</strong>?
          This tokenized asset will be removed from the registry.
        </p>

        <div className="modal-actions delete-modal-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Yes, Delete Asset'}
          </button>
        </div>
      </div>
    </div>
  );
}
