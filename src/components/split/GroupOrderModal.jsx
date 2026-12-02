import { useState } from "react";
import GuestManager from "./GuestManager";
import ItemAssignment from "./ItemAssignment";
import SplitSummary from "./SplitSummary";
import { buildUnits, computeSplit } from "../../split/engine";
import { MISSING_GUEST_MESSAGE, groupPeople } from "../../split/groupOrder";

const TITLES = { guests: "Commander à plusieurs", assign: "Qui a pris quoi ?", summary: "Répartition" };

export default function GroupOrderModal({ cart, group, charges, onAction, onAddGuest, onClose, onCheckout }) {
  const [step, setStep] = useState(group.guests.length ? "assign" : "guests");
  const [missing, setMissing] = useState(false);
  const people = groupPeople(group);
  const split = computeSplit({ cart, people, assignments: group.assignments, feeMode: group.feeMode, charges });
  const hasGuests = group.guests.length > 0;

  function next() {
    if (!hasGuests) return setMissing(true);
    setStep(step === "guests" ? "assign" : "summary");
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={TITLES[step]} onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{TITLES[step]}</h2>
        {step === "guests" && (
          <GuestManager group={group} onAction={onAction}
            onAddGuest={(name) => { setMissing(false); onAddGuest(name); }}
            missingMessage={missing && !hasGuests ? MISSING_GUEST_MESSAGE : ""} />
        )}
        {step === "assign" && (
          <ItemAssignment units={buildUnits(cart)} people={people} assignments={group.assignments} split={split}
            onAssign={(key, assignment) => onAction({ type: "assign", key, assignment })} />
        )}
        {step === "summary" && (
          <SplitSummary split={split} feeMode={group.feeMode}
            onFeeMode={(feeMode) => onAction({ type: "setFeeMode", feeMode })} />
        )}
        {step === "guests" && !hasGuests && (
          <button type="button" className="split-link" onClick={onClose}>Commander seul</button>
        )}
        <div className="modal-actions split-actions">
          {step === "guests"
            ? <button type="button" className="modal-btn-secondary" onClick={onClose}>Fermer</button>
            : <button type="button" className="modal-btn-secondary" onClick={() => setStep(step === "summary" ? "assign" : "guests")}>Retour</button>}
          {step === "summary"
            ? <button type="button" className="modal-btn-primary" onClick={onCheckout}>Passer au paiement</button>
            : <button type="button" className="modal-btn-primary" onClick={next}>Continuer</button>}
        </div>
      </div>
    </div>
  );
}
