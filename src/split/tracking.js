import { load, save } from "../utils/storage.js";
import { cartItemCount } from "../utils/cartQuantity.js";

// Pendant les tests du prototype, les events s'écrivent dans un journal local (section 8).
export const EVENTS_KEY = "roofood.events";
const DAY = 86_400_000;

export const readEvents = () => load(EVENTS_KEY, []);

export function logEvent(name, properties) {
  save(EVENTS_KEY, [...readEvents(), { name, at: new Date().toISOString(), properties }]);
}

export const groupStartedProps = (group, cart, totalCents) => ({
  guest_count: group.guests.length,
  item_count: cartItemCount(cart),
  cart_total_cents: totalCents,
});

export function splitConfirmedProps(group, split, now) {
  const assignments = Object.values(group.assignments);
  return {
    guest_count: group.guests.length,
    shared_item_count: assignments.filter((a) => a.ids.length > 1).length,
    unequal_split_used: assignments.some((a) => a.ids.length > 1 && a.mode !== "equal"),
    fee_mode: group.feeMode,
    items_left_to_organizer_count: split.organizerDefaultCount,
    time_to_split_seconds: group.startedAt ? Math.round((now - group.startedAt) / 1000) : 0,
  };
}

export const splitSharedProps = (order, scope, now) => ({
  scope,
  guest_count: order.group.guests.length,
  minutes_since_order_placed: Math.floor((now - new Date(order.createdAt).getTime()) / 60_000),
});

export const repaymentProps = (order, amount, repaidCount, now) => ({
  amount_cents: amount,
  days_since_order: Math.floor((now - new Date(order.createdAt).getTime()) / DAY),
  repaid_count: repaidCount,
  guest_count: order.group.guests.length,
});
