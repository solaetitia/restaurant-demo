import { useState, useEffect, useEffectEvent } from "react";
import { Totals } from "./Cart";
import SplitSummary from "./split/SplitSummary";
import { demoCharges, restaurantName } from "../data";
import { computeSplit } from "../split/engine";
import { groupPeople } from "../split/groupOrder";
import { createOrder } from "../split/orders";
import { formatEuros, toCents } from "../utils/money";

function generateOrderNumber() {
  return "DL-" + Math.floor(10000 + Math.random() * 90000);
}

function ItemList({ cart, className = "" }) {
  return (
    <ul className={`modal-item-list ${className}`}>
      {cart.map((item) => (
        <li key={item.id} className="modal-item-row">
          <span className="modal-item-emoji">{item.emoji}</span>
          <span className="modal-item-name">{item.name}</span>
          <span className="modal-item-qty">x{item.quantity}</span>
          <span className="modal-item-price">{formatEuros(toCents(item.price) * item.quantity)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PaymentModal({ cart, group, charges, onTip, onAction, onEditSplit, onClose, onPaid, onViewOrder }) {
  const [step, setStep] = useState("summary");
  const [orderNumber] = useState(generateOrderNumber);
  const [paid, setPaid] = useState(null); // commande figée au moment du paiement
  const [form, setForm] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const isGroup = group.guests.length > 0;

  const completePayment = useEffectEvent(() => {
    onPaid(paid);
    setStep("success");
  });

  useEffect(() => {
    if (step !== "processing") return;
    const timer = setTimeout(() => completePayment(), 2000);
    return () => clearTimeout(timer);
  }, [step]);

  function pay() {
    setPaid(createOrder({
      id: orderNumber, at: new Date().toISOString(), restaurant: restaurantName, cart, group, charges,
    }));
    setStep("processing");
  }

  function handleOverlayClick() {
    if (step !== "processing") onClose();
  }

  function handleNumberChange(e) {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = digits.replace(/(.{4})/g, "$1 ").trim();
    setForm((f) => ({ ...f, number: formatted }));
  }

  function handleExpiryChange(e) {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
    const formatted = raw.length > 2 ? raw.slice(0, 2) + "/" + raw.slice(2) : raw;
    setForm((f) => ({ ...f, expiry: formatted }));
  }

  const canPay =
    form.name.trim() &&
    form.number.replace(/\s/g, "").length === 16 &&
    form.expiry.length === 5 &&
    form.cvv.length >= 3;

  const field = (label, key, props) => (
    <label className="card-label">
      {label}
      <input className="card-input" type="text" value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} {...props} />
    </label>
  );

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Paiement" onClick={(e) => e.stopPropagation()}>

        {step === "summary" && (
          <div className="modal-step">
            <h2 className="modal-title">Récapitulatif</h2>
            <ItemList cart={cart} />
            <div className="split-chips" role="group" aria-label="Pourboire">
              <span className="split-muted">Pourboire :</span>
              {demoCharges.tipChoicesCents.map((cents) => (
                <button key={cents} type="button" className={`split-tab ${charges.tipCents === cents ? "split-tab--on" : ""}`}
                  aria-pressed={charges.tipCents === cents} onClick={() => onTip(cents)}>{formatEuros(cents)}</button>
              ))}
            </div>
            <div className="modal-totals">
              <Totals charges={charges} className="modal-totals-row" totalClass="modal-totals-total" />
            </div>
            {isGroup && (
              <div className="split-section">
                <h3>Répartition</h3>
                <SplitSummary split={computeSplit({ cart, people: groupPeople(group), assignments: group.assignments, feeMode: group.feeMode, charges })}
                  feeMode={group.feeMode} onFeeMode={(feeMode) => onAction({ type: "setFeeMode", feeMode })} />
                <button type="button" className="split-link" onClick={onEditSplit}>Modifier les articles</button>
              </div>
            )}
            <div className="modal-actions split-actions">
              <button type="button" className="modal-btn-secondary" onClick={onClose}>Annuler</button>
              <button type="button" className="modal-btn-primary" onClick={() => setStep("card")}>Passer au paiement</button>
            </div>
          </div>
        )}

        {step === "card" && (
          <div className="modal-step">
            <h2 className="modal-title">Paiement</h2>
            <div className="card-form">
              {field("Nom sur la carte", "name", { placeholder: "Jeanne Martin" })}
              {field("Numéro de carte", "number", { placeholder: "1234 5678 9012 3456", inputMode: "numeric", onChange: handleNumberChange })}
              <div className="card-row">
                {field("Expiration", "expiry", { placeholder: "MM/AA", inputMode: "numeric", onChange: handleExpiryChange })}
                {field("CVV", "cvv", {
                  placeholder: "123", inputMode: "numeric", maxLength: 4,
                  onChange: (e) => setForm((f) => ({ ...f, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })),
                })}
              </div>
            </div>
            <div className="modal-actions">
              <button type="button" className="modal-btn-secondary" onClick={() => setStep("summary")}>Retour</button>
              <button type="button" className="modal-btn-primary" disabled={!canPay} onClick={pay}>
                Payer {formatEuros(charges.totalCents)}
              </button>
            </div>
          </div>
        )}

        {step === "processing" && (
          <div className="modal-step modal-step-centered">
            <div className="spinner" />
            <p className="processing-title">Paiement en cours…</p>
            <p className="processing-subtitle">Ne ferme pas cette fenêtre.</p>
          </div>
        )}

        {step === "success" && (
          <div className="modal-step modal-step-centered">
            <div className="success-icon">✓</div>
            <h2 className="success-title">Paiement réussi !</h2>
            <p className="success-meta">
              Commande {paid.id} · {new Date(paid.createdAt).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </p>
            <ItemList cart={paid.cart} className="modal-item-list--receipt" />
            <div className="modal-totals">
              <div className="modal-totals-row modal-totals-total">
                <span>Total payé</span><span>{formatEuros(paid.charges.totalCents)}</span>
              </div>
            </div>
            {paid.group.guests.length > 0 && (
              <>
                <button type="button" className="modal-btn-primary modal-btn-full" onClick={() => onViewOrder(paid.id, true)}>Partager la répartition</button>
                <button type="button" className="modal-btn-secondary modal-btn-full" onClick={() => onViewOrder(paid.id, false)}>Voir la commande</button>
              </>
            )}
            <button type="button" className="modal-btn-secondary modal-btn-full" onClick={onClose}>Nouvelle commande</button>
          </div>
        )}

      </div>
    </div>
  );
}
