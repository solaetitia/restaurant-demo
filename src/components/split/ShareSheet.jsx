import { useState } from "react";

const TARGETS = ["Messages", "WhatsApp", "Mail", "Copier"];

// Feuille de partage simulée du prototype : rien n'est envoyé.
export default function ShareSheet({ message, onClose, children }) {
  const [target, setTarget] = useState("");
  return (
    <div className="modal-overlay split-sheet-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Feuille de partage" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Partager (simulation)</h2>
        <pre className="split-message">{message}</pre>
        <div className="split-chips">
          {TARGETS.map((t) => <button key={t} type="button" className="filter-btn" onClick={() => setTarget(t)}>{t}</button>)}
        </div>
        <p className="split-muted" role="status">{target ? `${target} : simulation, aucun message n'a été envoyé.` : ""}</p>
        {children}
        <div className="modal-actions split-actions">
          <button type="button" className="modal-btn-primary" onClick={onClose}>Terminé</button>
        </div>
      </div>
    </div>
  );
}
