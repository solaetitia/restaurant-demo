import { test } from "node:test";
import assert from "node:assert/strict";
import { allocatePromo, computeSplit, largestRemainder, validateAssignment } from "./engine.js";

const people = [{ id: "me", name: "Marie" }, { id: "b", name: "B" }, { id: "c", name: "C" }];
const none = { deliveryCents: 0, serviceCents: 0, tipCents: 0, promoCents: 0 };
const line = (id, price, quantity = 1) => ({ id, name: `Plat ${id}`, price, quantity, vatRate: 10 });
const equal = (...ids) => ({ mode: "equal", ids });
const totals = (split) => split.persons.map((p) => p.total);

// A, B, C avec des sous-totaux 20,00 / 10,00 / 10,00
const trio = (extra) => computeSplit({
  cart: [line(1, 20), line(2, 10), line(3, 10)],
  people,
  assignments: { "1:0": equal("me"), "2:0": equal("b"), "3:0": equal("c") },
  charges: none,
  ...extra,
});

test("AC-3.1 / EC-1 : 10,00 à trois donne 3,34 / 3,33 / 3,33", () => {
  const split = computeSplit({ cart: [line(1, 10)], people, assignments: { "1:0": equal("me", "b", "c") }, charges: none });
  assert.deepEqual(totals(split), [334, 333, 333]);
});

test("EC-2 : 0,01 à deux", () => {
  assert.deepEqual(largestRemainder(1, [1, 1]), [1, 0]);
});

test("AC-4.1 : parts 2 et 1 sur 12,00", () => {
  const split = computeSplit({
    cart: [line(1, 12)], people, charges: none,
    assignments: { "1:0": { mode: "shares", ids: ["b", "c"], values: { b: 2, c: 1 } } },
  });
  assert.deepEqual(totals(split), [0, 800, 400]);
});

test("AC-4.2 / 4.3 : les montants fixes doivent égaler le prix", () => {
  const wrong = validateAssignment(1000, { mode: "amounts", ids: ["a", "b"], values: { a: 600, b: 300 } });
  assert.equal(wrong.ok, false);
  assert.equal(wrong.message, "Il reste 1,00 € à répartir");
  assert.equal(validateAssignment(1000, { mode: "amounts", ids: ["a", "b"], values: { a: 600, b: 400 } }).ok, true);
});

test("AC-5.1 : frais au prorata", () => {
  const split = trio({ charges: { ...none, deliveryCents: 299 } });
  assert.deepEqual(split.persons.map((p) => p.fees), [149, 75, 75]);
});

test("AC-5.2 / EC-7 : frais équitables", () => {
  const split = trio({ feeMode: "equal", charges: { ...none, deliveryCents: 299 } });
  assert.deepEqual(split.persons.map((p) => p.fees), [100, 100, 99]);
});

test("AC-5.3 : promotion au prorata", () => {
  const split = trio({ charges: { ...none, promoCents: 400 } });
  assert.deepEqual(split.persons.map((p) => p.promo), [200, 100, 100]);
});

test("EC-15 : la part de promotion est plafonnée au sous-total, l'excédent redistribué", () => {
  assert.deepEqual(allocatePromo(1000, [{ subtotal: 300 }, { subtotal: 2000 }], "equal"), [300, 700]);
});

test("MR-8 : sans article, pas de frais en mode équitable", () => {
  const split = computeSplit({
    cart: [line(1, 10)], people, feeMode: "equal",
    assignments: { "1:0": equal("b") }, charges: { ...none, deliveryCents: 299 },
  });
  assert.deepEqual(split.persons.map((p) => p.fees), [0, 299, 0]);
});

test("AC-2.3 / MR-13 : chaque unité s'assigne, le reste revient à l'organisateur", () => {
  const split = computeSplit({ cart: [line(1, 5, 3)], people, assignments: { "1:1": equal("b") }, charges: none });
  assert.deepEqual(totals(split), [1000, 500, 0]);
  assert.equal(split.organizerDefaultCount, 2);
});

test("MR-19 / EC-20 : article remboursé et commande annulée", () => {
  assert.deepEqual(totals(trio({ refundedKeys: ["2:0"] })), [2000, 0, 1000]);
  assert.equal(trio({ cancelled: true, charges: { ...none, deliveryCents: 299 } }).totalCents, 0);
});

test("propriété : la somme des parts égale le total, au centime", () => {
  let seed = 42;
  const random = (n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  for (let run = 0; run < 600; run += 1) {
    const group = Array.from({ length: 1 + random(9) }, (_, i) => ({ id: i === 0 ? "me" : `g${i}`, name: `P${i}` }));
    const cart = Array.from({ length: 1 + random(6) }, (_, i) => line(i, (1 + random(3000)) / 100, 1 + random(3)));
    const assignments = {};
    for (const item of cart) {
      for (let u = 0; u < item.quantity; u += 1) {
        const ids = group.filter(() => random(2)).map((p) => p.id);
        if (!ids.length) continue;
        const price = Math.round(item.price * 100);
        const mode = ["equal", "shares", "amounts"][random(3)];
        let values = Object.fromEntries(ids.map((id) => [id, 1 + random(4)]));
        if (mode === "amounts") {
          const parts = largestRemainder(price, ids.map((id) => values[id]));
          values = Object.fromEntries(ids.map((id, i) => [id, parts[i]]));
        }
        assignments[`${item.id}:${u}`] = { mode, ids, values };
      }
    }
    const itemsCents = cart.reduce((s, i) => s + Math.round(i.price * 100) * i.quantity, 0);
    const charges = { deliveryCents: random(500), serviceCents: random(200), tipCents: random(400), promoCents: random(itemsCents + 500) };
    const promo = Math.min(charges.promoCents, itemsCents);
    for (const feeMode of ["prorata", "equal"]) {
      const split = computeSplit({ cart, people: group, assignments, feeMode, charges });
      const sum = (key) => split.persons.reduce((s, p) => s + p[key], 0);
      assert.equal(sum("subtotal"), itemsCents);
      assert.equal(sum("fees"), charges.deliveryCents + charges.serviceCents);
      assert.equal(sum("tip"), charges.tipCents);
      assert.equal(sum("promo"), promo);
      assert.equal(split.totalCents, itemsCents + charges.deliveryCents + charges.serviceCents + charges.tipCents - promo);
      assert.equal(sum("vat"), split.vatCents);
      assert.ok(split.persons.every((p) => p.total >= 0 && p.promo <= p.subtotal));
    }
  }
});

test("AC-6.4 : la TVA répartie égale la TVA contenue dans le total", () => {
  const split = trio({ charges: { ...none, deliveryCents: 299 } });
  // 20,00 et 10,00 à 10 % : 1,82 + 0,91 + 0,91 ; livraison 2,99 à 20 % : 0,50
  assert.equal(split.vatCents, 182 + 91 + 91 + 50);
});
