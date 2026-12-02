import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyGroup, groupPeople, groupReducer, guestError } from "./groupOrder.js";
import { declare, gapLabel, markPaid, receivePartial, refuse, statusOf, summary } from "./repayments.js";
import { createOrder, orderSplit } from "./orders.js";
import { fingerprint, groupMessage, individualMessage, reminderMessage } from "./messages.js";
import { splitConfirmedProps } from "./tracking.js";
import { formatEuros } from "../utils/money.js";

const add = (group, name, id) => groupReducer(group, { type: "addGuest", name, id });
const group = add(add({ ...emptyGroup, organizerName: "Marie" }, "Léa", "a"), "Léa", "b");
const order = createOrder({
  id: "DL-1", at: "2026-12-02T12:00:00Z", restaurant: "Roofood",
  cart: [{ id: 1, name: "Pizza", price: 12.4, quantity: 1, vatRate: 10 }],
  group: { ...group, assignments: { "1:0": { mode: "equal", ids: ["a"] } } },
  charges: { deliveryCents: 0, serviceCents: 0, tipCents: 0, promoCents: 0 },
});

test("AC-1.2 / 1.3 : prénom requis et 8 convives maximum", () => {
  assert.ok(guestError(emptyGroup, "  "));
  let full = emptyGroup;
  for (let i = 0; i < 8; i += 1) full = add(full, `P${i}`, `p${i}`);
  assert.equal(guestError(full, "Neuf"), "Maximum 8 convives");
});

test("EC-12 : prénoms en double", () => {
  assert.deepEqual(groupPeople(group).map((p) => p.name), ["Marie", "Léa", "Léa (2)"]);
});

test("AC-3.2 / EC-11 : retirer un convive recalcule ses articles", () => {
  const shared = groupReducer(group, { type: "assign", key: "1:0", assignment: { mode: "equal", ids: ["me", "a", "b"] } });
  assert.deepEqual(groupReducer(shared, { type: "removeGuest", id: "a" }).assignments["1:0"].ids, ["me", "b"]);
});

test("AC-9.6 : remboursement partiel", () => {
  const record = receivePartial(1240, undefined, 1000, "d");
  assert.equal(statusOf(1240, record), "partial");
  assert.equal(summary(orderSplit(order), { a: record }).remaining, 240);
});

test("AC-12 : déclarer, confirmer, refuser", () => {
  const pending = declare(1240, undefined);
  assert.equal(statusOf(1240, pending), "pending");
  const s = summary(orderSplit(order), { a: pending });
  assert.deepEqual([s.remaining, s.toConfirm], [1240, 1240]);
  assert.equal(statusOf(1240, refuse(pending)), "todo");
  assert.equal(statusOf(1240, markPaid(1240, pending, "d")), "paid");
});

test("EC-19 / 21 / 23 : écarts, double appui, trop-perçu", () => {
  const paid = markPaid(1240, undefined, "d");
  assert.equal(markPaid(1240, paid, "autre"), paid);
  assert.equal(statusOf(1440, paid), "paid");
  assert.equal(gapLabel(1440, paid), `À ajuster : +${formatEuros(200)}`);
  assert.equal(gapLabel(1090, paid), `Trop-perçu : ${formatEuros(150)}`);
  const over = receivePartial(1240, undefined, 2000, "d");
  assert.equal(summary(orderSplit(order), { a: over }).remaining, 0);
});

test("AC-7 / 8 : les messages portent les montants du suivi, sans paiement", () => {
  const split = orderSplit(order);
  const messages = [groupMessage(order, split), individualMessage(order, split, "a"), reminderMessage(order, split, "a", 240)];
  assert.ok(messages[0].includes(`Léa : ${formatEuros(1240)}`));
  assert.ok(messages[1].includes(`Total à rembourser à Marie : ${formatEuros(1240)}`));
  assert.ok(messages[1].includes("Léa (2)"));
  for (const message of messages) assert.doesNotMatch(message, /iban|rib|paypal|lydia|virement|https?:/i);
  assert.notEqual(fingerprint(split), fingerprint(orderSplit({ ...order, cancelled: true })));
});

test("tracking : propriétés de split_confirmed", () => {
  assert.deepEqual(splitConfirmedProps({ ...order.group, startedAt: 1000 }, orderSplit(order), 31000), {
    guest_count: 2, shared_item_count: 0, unequal_split_used: false,
    fee_mode: "prorata", items_left_to_organizer_count: 0, time_to_split_seconds: 30,
  });
});
