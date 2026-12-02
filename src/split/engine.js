import { formatEuros, toCents } from "../utils/money.js";

export const ORGANIZER_ID = "me";
const FEE_VAT_RATE = 20;

// Méthode du plus grand reste (MR-6) : la somme des parts vaut toujours le total.
// À restes égaux, l'ordre du tableau décide (organisateur en premier).
export function largestRemainder(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const shares = weights.map((w) => Math.floor((total * w) / sum));
  let left = total - shares.reduce((a, b) => a + b, 0);
  weights
    .map((w, index) => ({ index, rest: (total * w) % sum }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
    .forEach(({ index }) => {
      if (left > 0) {
        shares[index] += 1;
        left -= 1;
      }
    });
  return shares;
}

// Chaque unité d'une ligne du panier s'assigne séparément (AC-2.3).
export function buildUnits(cart) {
  return cart.flatMap((item) =>
    Array.from({ length: item.quantity }, (_, i) => ({
      key: `${item.id}:${i}`,
      name: item.quantity > 1 ? `${item.name} (${i + 1}/${item.quantity})` : item.name,
      emoji: item.emoji,
      priceCents: toCents(item.price),
      vatRate: item.vatRate ?? 10,
    }))
  );
}

export function validateAssignment(priceCents, assignment) {
  const { mode, ids, values = {} } = assignment;
  if (!ids.length) return { ok: false, message: "Choisis au moins une personne" };
  if (mode === "shares") {
    const valid = ids.every((id) => Number.isInteger(values[id]) && values[id] >= 0);
    if (!valid || ids.every((id) => values[id] === 0)) {
      return { ok: false, message: "Saisis des parts en nombres entiers, au moins une supérieure à 0" };
    }
  }
  if (mode === "amounts") {
    if (!ids.every((id) => Number.isInteger(values[id]) && values[id] >= 0)) {
      return { ok: false, message: "Saisis un montant pour chaque personne" };
    }
    const gap = priceCents - ids.reduce((sum, id) => sum + values[id], 0);
    if (gap > 0) return { ok: false, message: `Il reste ${formatEuros(gap)} à répartir` };
    if (gap < 0) return { ok: false, message: `${formatEuros(-gap)} en trop` };
  }
  return { ok: true, message: "" };
}

// Parts d'une unité, dans l'ordre des personnes. Sans assignation : organisateur (MR-13).
function splitUnit(unit, assignment, people) {
  const ids = people.map((p) => p.id).filter((id) => assignment?.ids.includes(id));
  if (!ids.length) return [[ORGANIZER_ID, unit.priceCents]];
  const values = assignment.values ?? {};
  if (assignment.mode === "amounts" && validateAssignment(unit.priceCents, { ...assignment, ids }).ok) {
    return ids.map((id) => [id, values[id]]);
  }
  let weights = ids.map(() => 1);
  if (assignment.mode === "shares" && validateAssignment(unit.priceCents, { ...assignment, ids }).ok) {
    weights = ids.map((id) => values[id]);
  }
  const shares = largestRemainder(unit.priceCents, weights);
  return ids.map((id, i) => [id, shares[i]]);
}

// Frais et pourboire (MR-7, MR-8).
function allocateFee(amount, persons, feeMode) {
  const weights = persons.map((p) => (feeMode === "equal" ? Number(p.hasItems) : p.subtotal));
  if (weights.every((w) => w === 0)) return persons.map((_, i) => (i === 0 ? amount : 0));
  return largestRemainder(amount, weights);
}

// Promotion : une part ne dépasse jamais le sous-total, l'excédent est redistribué (MR-9).
export function allocatePromo(amount, persons, feeMode) {
  const shares = persons.map(() => 0);
  let left = Math.min(amount, persons.reduce((sum, p) => sum + p.subtotal, 0));
  while (left > 0) {
    const weights = persons.map((p, i) => {
      if (shares[i] >= p.subtotal) return 0;
      return feeMode === "equal" ? 1 : p.subtotal;
    });
    const round = largestRemainder(left, weights);
    round.forEach((value, i) => {
      const taken = Math.min(value, persons[i].subtotal - shares[i]);
      shares[i] += taken;
      left -= taken;
    });
  }
  return shares;
}

const includedVat = (cents, rate) => Math.round((cents * rate) / (100 + rate));

export function computeSplit({
  cart, people, assignments = {}, feeMode = "prorata", charges,
  refundedKeys = [], cancelled = false,
}) {
  const units = cancelled ? [] : buildUnits(cart).filter((u) => !refundedKeys.includes(u.key));
  const persons = people.map((p) => ({
    id: p.id, name: p.name, items: [], hasItems: false,
    subtotal: 0, fees: 0, tip: 0, promo: 0, vat: 0, total: 0,
  }));
  const byId = new Map(persons.map((p) => [p.id, p]));
  let organizerDefaultCount = 0;

  for (const unit of units) {
    const assignment = assignments[unit.key];
    if (!assignment?.ids.some((id) => byId.has(id))) organizerDefaultCount += 1;
    const parts = splitUnit(unit, assignment, people);
    const vatParts = largestRemainder(includedVat(unit.priceCents, unit.vatRate), parts.map(([, c]) => c));
    parts.forEach(([id, cents], i) => {
      const person = byId.get(id);
      person.hasItems = true;
      person.subtotal += cents;
      person.vat += vatParts[i];
      person.items.push({
        key: unit.key, name: unit.name, emoji: unit.emoji, cents,
        sharedBy: parts.length, priceCents: unit.priceCents,
      });
    });
  }

  if (!cancelled) {
    for (const amount of [charges.deliveryCents, charges.serviceCents]) {
      const shares = allocateFee(amount, persons, feeMode);
      const vatShares = largestRemainder(includedVat(amount, FEE_VAT_RATE), shares);
      persons.forEach((p, i) => { p.fees += shares[i]; p.vat += vatShares[i]; });
    }
    allocateFee(charges.tipCents, persons, feeMode).forEach((v, i) => { persons[i].tip = v; });

    const itemsCents = units.reduce((sum, u) => sum + u.priceCents, 0);
    const promos = allocatePromo(charges.promoCents, persons, feeMode);
    const promoTotal = promos.reduce((a, b) => a + b, 0);
    const promoVat = itemsCents === 0 ? 0 : Math.round(
      units.reduce((sum, u) => sum + (promoTotal * u.priceCents * u.vatRate) / (itemsCents * (100 + u.vatRate)), 0)
    );
    const promoVatShares = largestRemainder(promoVat, promos);
    persons.forEach((p, i) => { p.promo = promos[i]; p.vat -= promoVatShares[i]; });
  }

  persons.forEach((p) => { p.total = p.subtotal + p.fees + p.tip - p.promo; });

  return {
    persons,
    totalCents: persons.reduce((sum, p) => sum + p.total, 0),
    vatCents: persons.reduce((sum, p) => sum + p.vat, 0),
    organizerDefaultCount,
  };
}
