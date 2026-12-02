// Tous les calculs se font en centimes entiers (MR-1).
export function toCents(euros) {
  return Math.round(euros * 100);
}

export function formatEuros(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const units = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  return `${sign}${units},${String(abs % 100).padStart(2, "0")}\u00a0€`;
}

// Lit une saisie « 12,5 » ou « 12.50 » ; renvoie null si elle n'est pas un montant.
export function parseEuros(text) {
  const clean = String(text).trim().replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null;
  return toCents(Number(clean));
}
