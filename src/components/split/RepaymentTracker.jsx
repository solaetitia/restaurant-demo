import { useState } from "react";
import { ORGANIZER_ID } from "../../split/engine";
import {
  STATUS_LABELS, emptyRecord, gapLabel, markPaid, receivePartial, refuse,
  remainingFor, statusOf, summary, trackedGuests, unmark,
} from "../../split/repayments";
import { formatDate } from "../../split/messages";
import { formatEuros, parseEuros } from "../../utils/money";

function GuestRow({ person, record, cancelled, onChange, onRemind }) {
  const [amount, setAmount] = useState(null);
  const [error, setError] = useState("");
  const status = statusOf(person.total, record);
  const remaining = remainingFor(person.total, record);
  const gap = gapLabel(person.total, record);
  const today = () => new Date().toISOString();

  function savePartial(e) {
    e.preventDefault();
    const cents = parseEuros(amount);
    if (!cents) return setError("Saisis un montant supérieur à 0, par exemple 10,00");
    onChange(receivePartial(person.total, record, cents, today()));
    setAmount(null);
    setError("");
  }

  return (
    <li className="split-card">
      <div className="split-row">
        <strong className="split-grow">{person.name}</strong>
        <span className={`split-badge split-badge--${status}`}>{STATUS_LABELS[status]}</span>
        <strong>{formatEuros(person.total)}</strong>
      </div>
      {status === "partial" && <p className="split-muted">Reçu {formatEuros(record.received)}, reste {formatEuros(remaining)}</p>}
      {status === "paid" && record.date && <p className="split-muted">Remboursé le {formatDate(record.date)}</p>}
      {gap && <p className="split-note">{gap}</p>}
      <div className="split-chips">
        {(status === "todo" || status === "partial") && !cancelled && (
          <>
            <button type="button" className="add-btn" onClick={() => onChange(markPaid(person.total, record, today()))}>Marquer remboursé</button>
            <button type="button" className="split-link" onClick={() => setAmount("")}>Montant partiel</button>
            <button type="button" className="split-link" onClick={() => onRemind(person.id, remaining)}>Relancer</button>
          </>
        )}
        {status === "pending" && (
          <>
            <button type="button" className="add-btn" onClick={() => onChange(markPaid(person.total, record, today()))}>Confirmer</button>
            <button type="button" className="split-link" onClick={() => onChange(refuse(record))}>Refuser</button>
          </>
        )}
        {(status === "paid" || status === "partial") && (
          <button type="button" className="split-link" onClick={() => onChange(unmark())}>Annuler le marquage</button>
        )}
      </div>
      {amount !== null && (status === "todo" || status === "partial") && (
        <form className="split-add" onSubmit={savePartial}>
          <label className="card-label">Montant reçu (€)
            <input className="card-input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <button type="submit" className="modal-btn-secondary">Enregistrer</button>
        </form>
      )}
      <p className="split-error" role="alert">{error}</p>
    </li>
  );
}

export default function RepaymentTracker({ split, repayments, cancelled, onChange, onRemind }) {
  const guests = trackedGuests(split, repayments);
  const totals = summary(split, repayments);
  const organizer = split.persons.find((p) => p.id === ORGANIZER_ID);
  const allPaid = totals.guestCount > 0 && totals.repaidCount === totals.guestCount && totals.remaining === 0;

  return (
    <div className="split-section">
      <div className="split-remaining" aria-live="polite">
        <span>Reste à récupérer</span>
        <strong>{formatEuros(totals.remaining)}</strong>
        {totals.toConfirm > 0 && <span>dont {formatEuros(totals.toConfirm)} à confirmer</span>}
        {cancelled ? <span>Commande annulée : rien à récupérer</span> : allPaid && <span>Tout est remboursé</span>}
      </div>
      <ul className="split-list">
        {guests.map((p) => (
          <GuestRow key={p.id} person={p} record={repayments[p.id] ?? emptyRecord} cancelled={cancelled}
            onChange={(record) => onChange(p, record)} onRemind={onRemind} />
        ))}
      </ul>
      <div className="split-row"><span className="split-grow">Ta part</span><strong>{formatEuros(organizer.total)}</strong></div>
    </div>
  );
}
