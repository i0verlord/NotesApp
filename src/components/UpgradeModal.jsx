import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

// Shown when a free user tries to add a note past the limit.
// Pro isn't available yet, so its button is disabled.
const UpgradeModal = ({ limit, onClose }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Portal to <body>: the dock uses `transform`, which would trap position:fixed.
  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-title"
        aria-describedby="upgrade-text"
      >
        <h2 id="upgrade-title">You&apos;ve reached {limit} notes</h2>
        <p id="upgrade-text">
          The free plan keeps up to {limit} notes. Upgrade to Pro for unlimited notes, or delete a
          note to make room.
        </p>
        <div className="modal-actions">
          <div className="modal-pro">
            <button type="button" className="btn" disabled aria-describedby="pro-soon">
              Upgrade to Pro
            </button>
            <small id="pro-soon">coming soon...</small>
          </div>
          <button type="button" className="btn btn-secondary" ref={closeRef} onClick={onClose}>
            Maybe later
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default UpgradeModal;
