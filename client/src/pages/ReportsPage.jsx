import { useEffect, useState } from 'react';
import { getReports } from '../api.js';
import { todayLocal } from '../dates.js';
import ReportCard from '../components/ReportCard.jsx';

export default function ReportsPage() {
  const [date, setDate] = useState(todayLocal);
  const [reports, setReports] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return undefined;
    let cancelled = false;
    setError('');
    getReports(date)
      .then((data) => !cancelled && setReports(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <div className="stack">
      <section className="panel">
        <label className="field inline">
          <span>Show reports for</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <p className="hint">
          The daily report covers this date, month to date starts on the 1st of its month, and the monthly report
          covers the whole month before.
        </p>
      </section>

      {error && (
        <p className="banner banner-error" role="alert">
          {error}
        </p>
      )}

      {reports && (
        <div className="report-grid">
          <ReportCard title="Daily" report={reports.daily} />
          <ReportCard title="Month to date" report={reports.monthToDate} />
          <ReportCard title="Previous month" report={reports.monthly} />
        </div>
      )}
    </div>
  );
}
