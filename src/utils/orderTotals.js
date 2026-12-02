import { demoCharges } from "../data.js";
import { toCents } from "./money.js";

export function cartItemsCents(cart) {
  return cart.reduce((sum, item) => sum + toCents(item.price) * item.quantity, 0);
}

// Frais, pourboire et promotion de démonstration. Les prix sont TTC : aucune taxe n'est ajoutée.
export function orderCharges(cart, tipCents = 0) {
  const itemsCents = cartItemsCents(cart);
  if (itemsCents === 0) {
    return { itemsCents: 0, deliveryCents: 0, serviceCents: 0, tipCents: 0, promoCents: 0, totalCents: 0 };
  }
  const { deliveryCents, serviceCents, promoCents: promo, promoMinCents } = demoCharges;
  const promoCents = itemsCents >= promoMinCents ? Math.min(promo, itemsCents) : 0;
  return {
    itemsCents,
    deliveryCents,
    serviceCents,
    tipCents,
    promoCents,
    totalCents: itemsCents + deliveryCents + serviceCents + tipCents - promoCents,
  };
}
