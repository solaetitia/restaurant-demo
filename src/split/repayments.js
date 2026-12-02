import { formatEuros } from "../utils/money.js";
import { ORGANIZER_ID } from "./engine.js";

// Statuts déclaratifs (MR-16, MR-17, MR-26 à MR-28) : jamais un paiement vérifié.
export const emptyRecord = { received: 0, date: null, declared: false, settled: false };

export const STATUS_LABELS = {
  todo: "Pas encore", partial: "Partiel", pending: "À confirmer", paid: "Remboursé",
};

export function statusOf(due, record = emptyRecord) {
  if (record.settled) return "paid";
  if (record.declared) return "pending";
  if (record.received > 0) return record.received >= due ? "paid" : "partial";
  return "todo";
}

export const remainingFor = (due, record = emptyRecord) => Math.max(0, due - record.received);

export function markPaid(due, record = emptyRecord, date) {
  if (statusOf(due, record) === "paid") return record; // double appui (EC-21)
  return { received: due, date, declared: false, settled: true };
}

export const unmark = () => emptyRecord;

export function receivePartial(due, record = emptyRecord, amount, date) {
  if (!(amount > 0) || statusOf(due, record) === "paid") return record;
  const received = record.received + amount;
  return { received, date, declared: false, settled: received >= due };
}

export function declare(due, record = emptyRecord) {
  const status = statusOf(due, record);
  if (status === "paid" || status === "pending") return record; // EC-28
  return { ...record, declared: true };
}

export const refuse = (record = emptyRecord) => ({ ...record, declared: false });

// Écart entre le dû et le reçu après un recalcul (EC-19).
export function gapLabel(due, record = emptyRecord) {
  if (statusOf(due, record) !== "paid") return "";
  const gap = due - record.received;
  if (gap > 0) return `À ajuster : +${formatEuros(gap)}`;
  if (gap < 0) return `Trop-perçu : ${formatEuros(-gap)}`;
  return "";
}

// Convives présents dans le suivi : l'organisateur et les convives sans article en sont exclus.
export function trackedGuests(split, repayments) {
  return split.persons.filter((p) => {
    if (p.id === ORGANIZER_ID) return false;
    const record = repayments[p.id] ?? emptyRecord;
    return p.total > 0 || record.received > 0 || record.declared;
  });
}

export function summary(split, repayments) {
  const guests = trackedGuests(split, repayments);
  let remaining = 0;
  let toConfirm = 0;
  let repaidCount = 0;
  for (const p of guests) {
    const record = repayments[p.id] ?? emptyRecord;
    const status = statusOf(p.total, record);
    remaining += remainingFor(p.total, record);
    if (status === "pending") toConfirm += remainingFor(p.total, record);
    if (status === "paid") repaidCount += 1;
  }
  return { remaining, toConfirm, repaidCount, guestCount: guests.length };
}
