import { formatEuros } from "../utils/money.js";
import { ORGANIZER_ID } from "./engine.js";

// Texte brut en français, sans coordonnées bancaires ni instruction de paiement (MR-18).
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

const intro = (order, split) =>
  `Commande Deliveroo chez ${order.restaurant} du ${formatDate(order.createdAt)}, ${formatEuros(split.totalCents)} au total.`;

function everyone(split) {
  const [organizer, ...guests] = split.persons;
  const lines = guests.map((p) => `• ${p.name} : ${formatEuros(p.total)}`);
  return [...lines, `• ${organizer.name} (a payé la commande) : ${formatEuros(organizer.total)}`].join("\n");
}

export function groupMessage(order, split) {
  return `${intro(order, split)}\nÀ rembourser à ${split.persons[0].name} :\n${everyone(split)}`;
}

export function itemLabel(item) {
  const shared = item.sharedBy > 1 ? ` (part d'un article à ${formatEuros(item.priceCents)})` : "";
  return `${item.name}${shared} : ${formatEuros(item.cents)}`;
}

export function individualMessage(order, split, personId) {
  const person = split.persons.find((p) => p.id === personId);
  const organizer = split.persons.find((p) => p.id === ORGANIZER_ID);
  const detail = [
    ...person.items.map((item) => `• ${itemLabel(item)}`),
    `• Frais : ${formatEuros(person.fees)}`,
    person.tip ? `• Pourboire : ${formatEuros(person.tip)}` : "",
    person.promo ? `• Promotion : -${formatEuros(person.promo)}` : "",
  ].filter(Boolean).join("\n");
  return `${person.name}, voici ta part.\n${intro(order, split)}\n${detail}\nTotal à rembourser à ${organizer.name} : ${formatEuros(person.total)}\n\nToute la répartition :\n${everyone(split)}`;
}

export function reminderMessage(order, split, personId, remaining) {
  const person = split.persons.find((p) => p.id === personId);
  return `Petit rappel, ${person.name} : il reste ${formatEuros(remaining)} à rembourser à ${split.persons[0].name} pour la commande chez ${order.restaurant} du ${formatDate(order.createdAt)}. Merci !`;
}

export const linkMessage = (order, url) =>
  `Voici la répartition de la commande chez ${order.restaurant} du ${formatDate(order.createdAt)} : ${url}`;

// Empreinte de ce qui est partagé, pour signaler un changement (AC-7.4).
export const fingerprint = (split) =>
  JSON.stringify(split.persons.map((p) => [p.id, p.name, p.total, p.items.map((i) => [i.key, i.cents])]));
