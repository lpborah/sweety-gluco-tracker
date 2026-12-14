import { formatRange } from '../dates.js';

export default function ReportCard({ title, report }) {
  return (
    <section className="panel report" aria-label={title}>
      <header className="report-head">
        <h2>{title}</h2>
        <p className="muted">{formatRange(report.from, report.to)}</p>
      </header>

      {report.count === 0 ? (
        <p className="empty-state">No readings in this period yet.</p>
      ) : (
        <dl className="stats">
          <div>
            <dt>Highest</dt>
            <dd>{report.highest}</dd>
          </div>
          <div>
            <dt>Lowest</dt>
            <dd>{report.lowest}</dd>
          </div>
          <div>
            <dt>Average</dt>
            <dd>{report.average.toFixed(1)}</dd>
          </div>
          <div>
            <dt>Readings</dt>
            <dd>{report.count}</dd>
          </div>
        </dl>
      )}

      {report.readings && report.readings.length > 0 && (
        <ul className="day-list">
          {report.readings.map((r) => (
            <li key={r.id}>
              <span>{r.slotLabel}</span>
              <strong>{r.value} mg/dl</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
