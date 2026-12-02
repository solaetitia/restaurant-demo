import { useState } from "react";
import GuestManager from "./GuestManager";
import ItemAssignment from "./ItemAssignment";
import RepaymentTracker from "./RepaymentTracker";
import SharePanel from "./SharePanel";
import ShareSheet from "./ShareSheet";
import SplitSummary from "./SplitSummary";
import { buildUnits } from "../../split/engine";
import { groupPeople, groupReducer } from "../../split/groupOrder";
import { fingerprint, formatDate, reminderMessage } from "../../split/messages";
import { orderSplit } from "../../split/orders";
import { emptyRecord, statusOf, summary } from "../../split/repayments";
import { logEvent, readEvents, repaymentProps, splitSharedProps } from "../../split/tracking";
import { formatEuros } from "../../utils/money";
import { newId } from "../../utils/newId";
import { navigate } from "../../utils/useHashRoute";

export default function OrderDetail({ order, onUpdate, startSharing, onSharingClosed }) {
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(startSharing);
  const [reminder, setReminder] = useState("");
  const [events, setEvents] = useState(null);
  const split = orderSplit(order);
  const units = buildUnits(order.cart);
  const changed = order.lastShared && order.lastShared !== fingerprint(split);

  const act = (action) => onUpdate((o) => ({ ...o, group: groupReducer(o.group, action) }));

  function changeRepayment(person, record) {
    const before = statusOf(person.total, order.repayments[person.id] ?? emptyRecord);
    const repayments = { ...order.repayments, [person.id]: record };
    if (before !== "paid" && statusOf(person.total, record) === "paid") {
      logEvent("repayment_marked", repaymentProps(order, record.received, summary(split, repayments).repaidCount, Date.now()));
    }
    onUpdate((o) => ({ ...o, repayments }));
  }

  function shared(scope, print) {
    logEvent("split_shared", splitSharedProps(order, scope, Date.now()));
    onUpdate((o) => ({ ...o, lastShared: print }));
  }

  const removalBlock = (id) =>
    (order.repayments[id]?.received > 0 ? "Annule d'abord le marquage de ce convive pour le retirer." : "");

  return (
    <section className="split-page">
      <button type="button" className="split-link" onClick={() => navigate("")}>← Retour à la carte</button>
      <h2>Commande {order.id}</h2>
      <p className="split-muted">{order.restaurant} · {formatDate(order.createdAt)} · payée {formatEuros(order.charges.totalCents)}</p>
      {changed && <p className="split-note">La répartition a changé depuis ton dernier partage</p>}

      <h3>Remboursements</h3>
      <RepaymentTracker split={split} repayments={order.repayments} cancelled={order.cancelled}
        onChange={changeRepayment} onRemind={(id, remaining) => setReminder(reminderMessage(order, split, id, remaining))} />

      {!order.cancelled && (
        <div className="split-chips">
          <button type="button" className="modal-btn-primary" onClick={() => setSharing(true)}>Partager la répartition</button>
          <button type="button" className="modal-btn-secondary" onClick={() => setEditing((v) => !v)}>
            {editing ? "Terminer la modification" : "Modifier la répartition"}
          </button>
        </div>
      )}

      {editing && !order.cancelled && (
        <>
          <GuestManager group={order.group} onAction={act} removalBlock={removalBlock}
            onAddGuest={(name) => act({ type: "addGuest", name, id: newId() })} />
          <ItemAssignment units={units.filter((u) => !order.refundedKeys.includes(u.key))} people={groupPeople(order.group)}
            assignments={order.group.assignments} split={split}
            onAssign={(key, assignment) => act({ type: "assign", key, assignment })} />
        </>
      )}

      <h3>Répartition</h3>
      <SplitSummary split={split} feeMode={order.group.feeMode}
        onFeeMode={editing ? (feeMode) => act({ type: "setFeeMode", feeMode }) : undefined} />

      <details className="split-test">
        <summary>Outils de test du prototype</summary>
        <p className="split-muted">Simuler un remboursement Deliveroo :</p>
        <div className="split-chips">
          {units.map((u) => (
            <button key={u.key} type="button" className="filter-btn" disabled={order.cancelled || order.refundedKeys.includes(u.key)}
              onClick={() => onUpdate((o) => ({ ...o, refundedKeys: [...o.refundedKeys, u.key] }))}>
              {u.name}{order.refundedKeys.includes(u.key) ? " (remboursé)" : ""}
            </button>
          ))}
          <button type="button" className="filter-btn" disabled={order.cancelled} onClick={() => onUpdate((o) => ({ ...o, cancelled: true }))}>
            Annuler la commande
          </button>
        </div>
        <button type="button" className="split-link" onClick={() => setEvents(readEvents())}>Afficher le journal des events</button>
        {events && <pre className="split-message">{events.map((e) => `${e.name} ${JSON.stringify(e.properties)}`).join("\n") || "Aucun event"}</pre>}
      </details>

      {sharing && (
        <SharePanel order={order} split={split} onShared={shared}
          onLinkDisabled={(linkDisabled) => onUpdate((o) => ({ ...o, linkDisabled }))}
          onClose={() => { setSharing(false); onSharingClosed(); }} />
      )}
      {reminder && <ShareSheet message={reminder} onClose={() => setReminder("")} />}
    </section>
  );
}
