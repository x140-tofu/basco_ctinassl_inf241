export default function ConfirmModal({
  open,
  type = "logout", // "logout" | "delete" | "warning" | "info"
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal-card kkwt-confirm-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="kkwt-modal-icon-wrap">
          {type === "logout" && (
            <svg
              width="76"
              height="76"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8b1e41"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="15 16 20 12 15 8" />
              <line x1="20" y1="12" x2="9" y2="12" />
            </svg>
          )}

          {type === "delete" && (
            <svg
              width="74"
              height="74"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8b1e41"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6" />
              <path d="M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          )}

          {type === "warning" && (
            <svg
              width="74"
              height="74"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#8b1e41"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
        </div>

        <p className="kkwt-modal-message">{message}</p>

        <div className="kkwt-modal-actions">
          <button
            type="button"
            className="pill-btn btn-gray kkwt-modal-btn"
            onClick={onConfirm}
          >
            {confirmText}
          </button>
          {cancelText && (
            <button
              type="button"
              className="pill-btn btn-plum kkwt-modal-btn"
              onClick={onCancel}
            >
              {cancelText}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}