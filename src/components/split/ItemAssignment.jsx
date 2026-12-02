import { useState } from "react";
import { ORGANIZER_ID, validateAssignment } from "../../split/engine";
import { formatEuros, parseEuros } from "../../utils/money";

const MODES = [["equal", "Équitable"], ["shares", "Parts"], ["amounts", "Montants"]];

function toDraft(assignment, people) {
  const known = assignment?.ids.filter((id) => people.some((p) => p.id === id)) ?? [];
  const ids = known.length ? known : [ORGANIZER_ID];
  const mode = known.length ? assignment.mode : "equal";
  const values = Object.fromEntries(Object.entries(assignment?.values ?? {}).map(([id, v]) => [
    id, mode === "amounts" ? (v / 100).toFixed(2).replace(".", ",") : String(v),
  ]));
  return { shared: ids.length > 1 || mode !== "equal", mode, ids, values };
}

function UnitRow({ unit, people, assignment, onAssign }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const view = draft ?? toDraft(assignment, people);

  function commit(next) {
    setDraft(next);
    setError("");
    if (next.mode === "equal") onAssign(unit.key, { mode: "equal", ids: next.ids });
  }

  function pick(id) {
    if (!view.shared) return commit({ ...view, ids: [id] });
    const ids = view.ids.includes(id) ? view.ids.filter((i) => i !== id) : [...view.ids, id];
    if (ids.length) commit({ ...view, ids });
  }

  function toggleShared() {
    if (view.shared) commit({ shared: false, mode: "equal", ids: [view.ids[0]], values: {} });
    else setDraft({ ...view, shared: true });
  }

  function validate() {
    const values = Object.fromEntries(view.ids.map((id) => {
      const text = (view.values[id] ?? "").trim();
      const value = view.mode === "amounts" ? parseEuros(text) : /^\d+$/.test(text) ? Number(text) : null;
      return [id, value];
    }));
    const next = { mode: view.mode, ids: view.ids, values };
    const result = validateAssignment(unit.priceCents, next);
    setError(result.message);
    if (result.ok) {
      onAssign(unit.key, next);
      setDraft(null);
    }
  }

  return (
    <li className="split-card">
      <div className="split-row">
        <span>{unit.emoji}</span>
        <strong className="split-grow">{unit.name}</strong>
        <strong>{formatEuros(unit.priceCents)}</strong>
      </div>
      <div className="split-chips">
        {people.map((p) => (
          <button key={p.id} type="button" className={`filter-btn ${view.ids.includes(p.id) ? "active" : ""}`}
            aria-pressed={view.ids.includes(p.id)} onClick={() => pick(p.id)}>{p.name}</button>
        ))}
      </div>
      <div className="split-chips">
        <button type="button" className="split-link" onClick={toggleShared}>
          {view.shared ? "Ne plus partager" : "Partager cet article"}
        </button>
        {view.shared && (
          <button type="button" className="split-link" onClick={() => commit({ ...view, ids: people.map((p) => p.id) })}>Tout le monde</button>
        )}
      </div>
      {view.shared && (
        <div className="split-chips" role="group" aria-label="Mode de partage">
          {MODES.map(([mode, label]) => (
            <button key={mode} type="button" className={`split-tab ${view.mode === mode ? "split-tab--on" : ""}`}
              aria-pressed={view.mode === mode} onClick={() => commit({ ...view, mode, values: {} })}>{label}</button>
          ))}
        </div>
      )}
      {view.shared && view.mode !== "equal" && (
        <div className="split-values">
          {people.filter((p) => view.ids.includes(p.id)).map((p) => (
            <label key={p.id} className="split-row">
              <span className="split-grow">{p.name}</span>
              <input className="card-input split-number" inputMode="decimal"
                placeholder={view.mode === "amounts" ? "0,00" : "1"} value={view.values[p.id] ?? ""}
                onChange={(e) => { setDraft({ ...view, values: { ...view.values, [p.id]: e.target.value } }); setError(""); }} />
              <span className="split-muted">{view.mode === "amounts" ? "€" : "part(s)"}</span>
            </label>
          ))}
          <button type="button" className="modal-btn-secondary" onClick={validate}>
            {draft ? "Valider le partage" : "Partage validé"}
          </button>
          {draft && !error && <p className="split-muted">Non appliqué tant que tu n'as pas validé.</p>}
        </div>
      )}
      <p className="split-error" role="alert">{error}</p>
    </li>
  );
}

export default function ItemAssignment({ units, people, assignments, split, onAssign }) {
  return (
    <div className="split-section">
      <div className="split-subtotals" aria-live="polite">
        {split.persons.map((p) => (
          <span key={p.id} className="split-pill">{p.name} · {formatEuros(p.subtotal)}</span>
        ))}
      </div>
      <ul className="split-list">
        {units.map((unit) => (
          <UnitRow key={unit.key} unit={unit} people={people} assignment={assignments[unit.key]} onAssign={onAssign} />
        ))}
      </ul>
    </div>
  );
}
