import { ORGANIZER_ID } from "./engine.js";

export const MAX_GUESTS = 8;
export const NAME_MAX = 20;
export const MISSING_GUEST_MESSAGE = "Il manque un invité : ajoute au moins un prénom pour partager l'addition.";

export const emptyGroup = {
  organizerName: "", guests: [], assignments: {}, feeMode: "prorata", startedAt: null,
};

export function guestError(group, name) {
  const clean = name.trim();
  if (!clean || clean.length > NAME_MAX) return `Le prénom compte 1 à ${NAME_MAX} caractères`;
  if (group.guests.length >= MAX_GUESTS) return `Maximum ${MAX_GUESTS} convives`;
  return "";
}

// Organisateur en premier, puis convives dans l'ordre d'ajout. Doublons : « Léa (2) » (EC-12).
export function groupPeople(group) {
  const seen = new Map();
  const label = (name) => {
    const count = (seen.get(name.toLowerCase()) ?? 0) + 1;
    seen.set(name.toLowerCase(), count);
    return count === 1 ? name : `${name} (${count})`;
  };
  return [{ id: ORGANIZER_ID, name: group.organizerName.trim() || "Moi" }, ...group.guests]
    .map((p) => ({ id: p.id, name: label(p.name) }));
}

function dropGuest(assignments, guestId) {
  const next = {};
  for (const [key, assignment] of Object.entries(assignments)) {
    if (!assignment.ids.includes(guestId)) next[key] = assignment;
    else {
      const ids = assignment.ids.filter((id) => id !== guestId);
      // Les parts restantes sont recalculées à égalité (AC-3.2) ; sans personne : organisateur (EC-11).
      if (ids.length) next[key] = { mode: "equal", ids };
    }
  }
  return next;
}

export function groupReducer(group, action) {
  switch (action.type) {
    case "addGuest": {
      if (guestError(group, action.name)) return group;
      return { ...group, guests: [...group.guests, { id: action.id, name: action.name.trim() }] };
    }
    case "removeGuest":
      return {
        ...group,
        guests: group.guests.filter((g) => g.id !== action.id),
        assignments: dropGuest(group.assignments, action.id),
      };
    case "assign": {
      const assignments = { ...group.assignments };
      if (action.assignment) assignments[action.key] = action.assignment;
      else delete assignments[action.key];
      return { ...group, assignments };
    }
    case "removeItem":
      return {
        ...group,
        assignments: Object.fromEntries(
          Object.entries(group.assignments).filter(([key]) => !key.startsWith(`${action.itemId}:`))
        ),
      };
    case "setFeeMode":
      return { ...group, feeMode: action.feeMode };
    case "setOrganizerName":
      return { ...group, organizerName: action.name.slice(0, NAME_MAX) };
    case "start":
      return { ...group, startedAt: action.at };
    default:
      return group;
  }
}
