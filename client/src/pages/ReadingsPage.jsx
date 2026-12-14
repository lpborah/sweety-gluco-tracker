import { useEffect, useState } from 'react';
import { listReadings } from '../api.js';
import { todayLocal } from '../dates.js';
import DayStrip from '../components/DayStrip.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingsHistory from '../components/ReadingsHistory.jsx';

export default function ReadingsPage() {
  const [date, setDate] = useState(todayLocal);
  const [dayReadings, setDayReadings] = useState([]);
  const [editing, setEditing] = useState(null);
  const [preset, setPreset] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => setRefreshKey((k) => k + 1);

  useEffect(() => {
    if (!date) return undefined;
    let cancelled = false;
    listReadings({ date, limit: 10 })
      .then((data) => !cancelled && setDayReadings(data.data))
      .catch(() => !cancelled && setDayReadings([]));
    return () => {
      cancelled = true;
    };
  }, [date, refreshKey]);

  const startEdit = (reading) => {
    setDate(reading.date);
    setEditing(reading);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startAdd = (slot) => {
    setEditing(null);
    setPreset({ slot, n: Date.now() });
  };

  const handleSaved = () => {
    setEditing(null);
    setPreset(null);
    refresh();
  };

  return (
    <div className="stack">
      <DayStrip
        date={date}
        readings={dayReadings}
        editingId={editing?.id}
        onAdd={startAdd}
        onEdit={startEdit}
      />
      <ReadingForm
        date={date}
        onDateChange={setDate}
        editing={editing}
        preset={preset}
        onSaved={handleSaved}
        onCancelEdit={() => setEditing(null)}
      />
      <ReadingsHistory refreshKey={refreshKey} onEdit={startEdit} onChanged={refresh} />
    </div>
  );
}
