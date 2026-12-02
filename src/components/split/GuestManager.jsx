import { useState } from "react";
import { ORGANIZER_ID } from "../../split/engine";
import { NAME_MAX, groupPeople, guestError } from "../../split/groupOrder";

export default function GuestManager({ group, onAction, onAddGuest, removalBlock, missingMessage }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);
  const guests = groupPeople(group).filter((p) => p.id !== ORGANIZER_ID);

  function submit(e) {
    e.preventDefault();
    const problem = guestError(group, name);
    setError(problem);
    if (problem) return;
    onAddGuest(name);
    setName("");
  }

  function askRemove(id) {
    const blocked = removalBlock?.(id);
    if (blocked) return setError(blocked);
    setError("");
    const hasItems = Object.values(group.assignments).some((a) => a.ids.includes(id));
    if (hasItems) setConfirmId(id);
    else onAction({ type: "removeGuest", id });
  }

  const message = error || missingMessage;

  return (
    <div className="split-section">
      <label className="card-label">
        Ton prénom (affiché dans les messages)
        <input className="card-input" maxLength={NAME_MAX} placeholder="Moi" value={group.organizerName}
          onChange={(e) => onAction({ type: "setOrganizerName", name: e.target.value })} />
      </label>

      <form className="split-add" onSubmit={submit}>
        <label className="card-label">
          Prénom de l'invité
          <input className="card-input" maxLength={NAME_MAX} placeholder="Samir" value={name}
            aria-invalid={Boolean(message)} onChange={(e) => { setName(e.target.value); setError(""); }} />
        </label>
        <button type="submit" className="modal-btn-primary" disabled={!name.trim()}>Ajouter</button>
      </form>
      <p className="split-error" role="alert">{message}</p>

      <ul className="split-list">
        {guests.map((guest) => (
          <li key={guest.id} className="split-row">
            <span className="split-grow">{guest.name}</span>
            {confirmId === guest.id ? (
              <>
                <span className="split-muted">Ses articles repasseront à ta charge.</span>
                <button type="button" className="split-link" onClick={() => { onAction({ type: "removeGuest", id: guest.id }); setConfirmId(null); }}>Confirmer</button>
                <button type="button" className="split-link" onClick={() => setConfirmId(null)}>Annuler</button>
              </>
            ) : (
              <button type="button" className="split-link" aria-label={`Retirer ${guest.name}`} onClick={() => askRemove(guest.id)}>Retirer</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
