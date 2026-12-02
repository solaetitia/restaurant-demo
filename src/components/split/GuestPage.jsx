import { useState } from "react";
import { ORGANIZER_ID } from "../../split/engine";
import { formatDate, itemLabel } from "../../split/messages";
import { orderSplit } from "../../split/orders";
import { STATUS_LABELS, declare, emptyRecord, statusOf } from "../../split/repayments";
import { formatEuros } from "../../utils/money";

// Page web simulée, en lecture seule, hormis « J'ai remboursé » sur sa ligne (MR-21 à MR-26).
export default function GuestPage({ order, onUpdate }) {
  const [myId, setMyId] = useState("");

  if (!order || order.linkDisabled) return <section className="split-page"><h2>Ce lien n'est plus actif</h2></section>;
  if (order.cancelled) return <section className="split-page"><h2>Commande annulée : rien à rembourser</h2></section>;

  const split = orderSplit(order);
  const guests = split.persons.filter((p) => p.id !== ORGANIZER_ID);
  const organizer = split.persons[0];

  function declareRepaid(person) {
    onUpdate((o) => ({
      ...o,
      repayments: { ...o.repayments, [person.id]: declare(person.total, o.repayments[person.id] ?? emptyRecord) },
    }));
  }

  return (
    <section className="split-page">
      <h2>{order.restaurant}</h2>
      <p className="split-muted">{formatDate(order.createdAt)} · {formatEuros(split.totalCents)} · payée par {organizer.name}</p>
      <label className="card-label">Qui es-tu ?
        <select className="card-input" value={myId} onChange={(e) => setMyId(e.target.value)}>
          <option value="">Choisis ton prénom</option>
          {guests.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <ul className="split-list">
        {split.persons.map((p) => {
          const status = p.id === ORGANIZER_ID || p.total === 0 ? null : statusOf(p.total, order.repayments[p.id]);
          return (
            <li key={p.id} className="split-card">
              <div className="split-row">
                <strong className="split-grow">{p.name}</strong>
                {status && <span className={`split-badge split-badge--${status}`}>{STATUS_LABELS[status]}</span>}
                <strong>{formatEuros(p.total)}</strong>
              </div>
              {p.items.map((item) => <p key={item.key} className="split-muted">{itemLabel(item)}</p>)}
              <p className="split-muted">
                Frais {formatEuros(p.fees)} · Pourboire {formatEuros(p.tip)} · Promotion {formatEuros(-p.promo)}
              </p>
              {myId === p.id && (status === "todo" || status === "partial") && (
                <button type="button" className="add-btn" onClick={() => declareRepaid(p)}>J'ai remboursé</button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
