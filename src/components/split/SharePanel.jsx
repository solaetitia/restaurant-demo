import { useState } from "react";
import ShareSheet from "./ShareSheet";
import { ORGANIZER_ID } from "../../split/engine";
import { fingerprint, groupMessage, individualMessage, linkMessage } from "../../split/messages";
import { formatEuros } from "../../utils/money";
import { linkUrl } from "../../utils/useHashRoute";

export default function SharePanel({ order, split, onShared, onLinkDisabled, onClose }) {
  const [sheet, setSheet] = useState(null);
  const guests = split.persons.filter((p) => p.id !== ORGANIZER_ID && p.total > 0); // AC-7.5
  const changed = order.lastShared && order.lastShared !== fingerprint(split);

  function open(scope, message) {
    onShared(scope, fingerprint(split));
    setSheet({ scope, message });
  }

  if (sheet) {
    return (
      <ShareSheet message={sheet.message} onClose={() => setSheet(null)}>
        {sheet.scope === "link" && <p><a className="split-link" href={linkUrl(order.id)} onClick={onClose}>Ouvrir la page (aperçu convive)</a></p>}
      </ShareSheet>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Partager la répartition" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Partager la répartition</h2>
        {changed && <p className="split-note">La répartition a changé depuis ton dernier partage</p>}
        <div className="split-section">
          <button type="button" className="checkout-btn" onClick={() => open("group", groupMessage(order, split))}>Au groupe</button>
          {guests.map((p) => (
            <button key={p.id} type="button" className="modal-btn-secondary" onClick={() => open("individual", individualMessage(order, split, p.id))}>
              À {p.name} · {formatEuros(p.total)}
            </button>
          ))}
          {order.linkDisabled ? (
            <button type="button" className="modal-btn-secondary" onClick={() => onLinkDisabled(false)}>Réactiver le lien</button>
          ) : (
            <>
              <button type="button" className="modal-btn-secondary" onClick={() => open("link", linkMessage(order, linkUrl(order.id)))}>Par lien</button>
              <button type="button" className="split-link" onClick={() => onLinkDisabled(true)}>Désactiver le lien</button>
            </>
          )}
        </div>
        <div className="modal-actions split-actions">
          <button type="button" className="modal-btn-secondary" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
