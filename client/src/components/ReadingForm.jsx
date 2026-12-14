import { useEffect, useState } from 'react';
import { createReading, updateReading } from '../api.js';
import { SLOTS } from '../slots.js';
import { todayLocal } from '../dates.js';

// `preset` is { slot, n } - the day strip uses it to pre-select a slot.
export default function ReadingForm({ date, onDateChange, editing, preset, onSaved, onCancelEdit }) {
  const [slot, setSlot] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  // Fill the form when a reading is chosen for editing or a slot is chosen on the strip.
  useEffect(() => {
    setError('');
    setFieldErrors({});
    if (editing || preset) setSaved(''); // keep the "saved" message right after a save
    if (editing) {
      setSlot(editing.slot);
      setValue(String(editing.value));
    } else {
      setSlot(preset?.slot || '');
      setValue('');
    }
  }, [editing?.id, preset?.n]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSaved('');
    setBusy(true);
    try {
      const body = { date, slot, value: value.trim() };
      if (editing) await updateReading(editing.id, body);
      else await createReading(body);
      setSaved(editing ? 'Reading updated.' : 'Reading saved.');
      setSlot('');
      setValue('');
      onSaved();
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel reading-form" onSubmit={handleSubmit} noValidate>
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>

      <div className="form-row">
        <label className="field">
          <span>Date</span>
          <input type="date" value={date} max={todayLocal()} onChange={(e) => onDateChange(e.target.value)} />
          {fieldErrors.date && <small className="field-error">{fieldErrors.date}</small>}
        </label>

        <label className="field">
          <span>Time slot</span>
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="">Choose a slot</option>
            {SLOTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          {fieldErrors.slot && <small className="field-error">{fieldErrors.slot}</small>}
        </label>

        <label className="field">
          <span>Glucose (mg/dl)</span>
          <input
            type="number"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 112"
          />
          {fieldErrors.value && <small className="field-error">{fieldErrors.value}</small>}
        </label>
      </div>

      {error && (
        <p className="banner banner-error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="banner banner-ok" role="status">
          {saved}
        </p>
      )}

      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Save reading'}
        </button>
        {editing && (
          <button type="button" className="secondary" onClick={onCancelEdit}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
