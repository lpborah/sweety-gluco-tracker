import { SLOTS } from '../slots.js';
import { formatDate } from '../dates.js';

// The four slots of the selected day. Filled slots show the value, empty ones invite you to add.
export default function DayStrip({ date, readings, editingId, onAdd, onEdit }) {
  const bySlot = Object.fromEntries(readings.map((r) => [r.slot, r]));
  const filled = readings.length;

  return (
    <section className="panel" aria-labelledby="strip-title">
      <div className="strip-head">
        <h2 id="strip-title">{formatDate(date)}</h2>
        <p className="muted">{filled} of {SLOTS.length} readings recorded</p>
      </div>
      <ul className="strip">
        {SLOTS.map((s) => {
          const reading = bySlot[s.key];
          return (
            <li key={s.key} className={reading ? 'cell filled' : 'cell'}>
              <span className="cell-label">{s.label}</span>
              {reading ? (
                <>
                  <span className="cell-value">
                    {reading.value}
                    <small> mg/dl</small>
                  </span>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => onEdit(reading)}
                    disabled={editingId === reading.id}
                  >
                    {editingId === reading.id ? 'Editing' : 'Edit'}
                  </button>
                </>
              ) : (
                <>
                  <span className="cell-value empty">Not recorded</span>
                  <button type="button" className="link-button" onClick={() => onAdd(s.key)}>
                    Add reading
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
