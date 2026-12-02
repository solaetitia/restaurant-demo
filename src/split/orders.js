import { computeSplit } from "./engine.js";
import { groupPeople } from "./groupOrder.js";

export function createOrder({ id, at, restaurant, cart, group, charges }) {
  return {
    id, createdAt: at, restaurant, cart, charges, group,
    refundedKeys: [], cancelled: false, repayments: {},
    lastShared: null, linkDisabled: false,
  };
}

export function orderSplit(order) {
  return computeSplit({
    cart: order.cart,
    people: groupPeople(order.group),
    assignments: order.group.assignments,
    feeMode: order.group.feeMode,
    charges: order.charges,
    refundedKeys: order.refundedKeys,
    cancelled: order.cancelled,
  });
}
