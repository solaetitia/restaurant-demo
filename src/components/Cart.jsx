import { formatEuros, toCents } from "../utils/money";

export default function Cart({ cart, charges, guestCount, isOpen, onClose, onRemove, onGroup, onCheckout }) {
  return (
    <aside id="cart-panel" className={`cart ${isOpen ? "cart--open" : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
      <div className="cart-header">
        <h2>Ta commande</h2>
        <button type="button" className="cart-close-btn" aria-label="Fermer le panier" onClick={onClose}>✕</button>
      </div>

      {cart.length === 0 ? (
        <p className="cart-empty">Aucun article pour l'instant.</p>
      ) : (
        <ul className="cart-list">
          {cart.map((item) => (
            <li key={item.id} className="cart-item">
              <span className="cart-item-emoji">{item.emoji}</span>
              <div className="cart-item-details">
                <span className="cart-item-name">{item.name}</span>
                <span className="cart-item-qty">x{item.quantity}</span>
              </div>
              <span className="cart-item-price">{formatEuros(toCents(item.price) * item.quantity)}</span>
              <button type="button" className="remove-btn" aria-label={`Retirer ${item.name}`} onClick={() => onRemove(item.id)}>✕</button>
            </li>
          ))}
        </ul>
      )}

      <div className="cart-totals">
        <Totals charges={charges} className="cart-totals-row" totalClass="total" />
      </div>

      {cart.length > 0 && (
        <button type="button" className="modal-btn-secondary" onClick={onGroup}>
          Commander à plusieurs{guestCount > 0 ? ` (${guestCount} invité${guestCount > 1 ? "s" : ""})` : ""}
        </button>
      )}
      <button type="button" className="checkout-btn" disabled={cart.length === 0} onClick={onCheckout}>
        Commander
      </button>
    </aside>
  );
}

export function Totals({ charges, className, totalClass }) {
  const rows = [
    ["Sous-total", charges.itemsCents],
    ["Livraison", charges.deliveryCents],
    ["Frais de service", charges.serviceCents],
    ["Pourboire", charges.tipCents],
    ["Promotion", -charges.promoCents],
  ];
  return (
    <>
      {rows.map(([label, cents]) => (
        <div key={label} className={className}><span>{label}</span><span>{formatEuros(cents)}</span></div>
      ))}
      <div className={`${className} ${totalClass}`}><span>Total TTC</span><span>{formatEuros(charges.totalCents)}</span></div>
    </>
  );
}
