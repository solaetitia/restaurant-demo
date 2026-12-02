import { ORGANIZER_ID } from "../../split/engine";
import { itemLabel } from "../../split/messages";
import { formatEuros } from "../../utils/money";

const FEE_MODES = [["prorata", "Au prorata"], ["equal", "Équitable"]];

function Row({ label, value }) {
  return <div className="modal-totals-row"><span>{label}</span><span>{value}</span></div>;
}

export default function SplitSummary({ split, feeMode, onFeeMode }) {
  const count = split.organizerDefaultCount;
  return (
    <div className="split-section">
      {onFeeMode && (
        <div className="split-chips" role="group" aria-label="Répartition des frais, du pourboire et des promotions">
          <span className="split-muted">Frais, pourboire et promo :</span>
          {FEE_MODES.map(([mode, label]) => (
            <button key={mode} type="button" className={`split-tab ${feeMode === mode ? "split-tab--on" : ""}`}
              aria-pressed={feeMode === mode} onClick={() => onFeeMode(mode)}>{label}</button>
          ))}
        </div>
      )}
      {count > 0 && <p className="split-note">{count} article{count > 1 ? "s" : ""} à ta charge</p>}
      <ul className="split-list">
        {split.persons.map((p) => (
          <li key={p.id} className="split-card">
            <div className="split-row">
              <strong className="split-grow">{p.name}{p.id === ORGANIZER_ID ? " (toi)" : ""}</strong>
              {!p.hasItems && <span className="split-badge">Aucun article</span>}
              <strong>{formatEuros(p.total)}</strong>
            </div>
            {p.items.map((item) => <p key={item.key} className="split-muted">{itemLabel(item)}</p>)}
            <Row label="Sous-total" value={formatEuros(p.subtotal)} />
            <Row label="Frais" value={formatEuros(p.fees)} />
            <Row label="Pourboire" value={formatEuros(p.tip)} />
            <Row label="Promotion" value={formatEuros(-p.promo)} />
            <Row label="dont TVA" value={formatEuros(p.vat)} />
          </li>
        ))}
      </ul>
      <div className="modal-totals-row modal-totals-total">
        <span>Total réparti</span><span>{formatEuros(split.totalCents)}</span>
      </div>
    </div>
  );
}
