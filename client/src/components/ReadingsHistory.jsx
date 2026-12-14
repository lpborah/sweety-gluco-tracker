import { useEffect, useState } from 'react';
import { deleteReading, listReadings } from '../api.js';
import { formatDate } from '../dates.js';

const PAGE_SIZE = 10;

export default function ReadingsHistory({ refreshKey, onEdit, onChanged }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    listReadings({ page, limit: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        // If the last item of the last page was deleted, step back one page.
        if (data.data.length === 0 && page > 1) setPage(page - 1);
        else {
          setResult(data);
          setError('');
        }
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [page, refreshKey]);

  async function handleDelete(reading) {
    const ok = window.confirm(`Delete the ${reading.slotLabel} reading of ${formatDate(reading.date)}?`);
    if (!ok) return;
    try {
      await deleteReading(reading.id);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="panel" aria-labelledby="history-title">
      <h2 id="history-title">All readings</h2>
      {error && (
        <p className="banner banner-error" role="alert">
          {error}
        </p>
      )}

      {result && result.total === 0 && (
        <p className="empty-state">No readings yet. Add your first one above and it will show up here.</p>
      )}

      {result && result.total > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Slot</th>
                  <th className="num">mg/dl</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.date)}</td>
                    <td>{r.slotLabel}</td>
                    <td className="num">{r.value}</td>
                    <td className="row-actions">
                      <button type="button" className="link-button" onClick={() => onEdit(r)}>
                        Edit
                      </button>
                      <button type="button" className="link-button danger" onClick={() => handleDelete(r)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span className="muted">
              Page {result.page} of {result.totalPages}
            </span>
            <button
              type="button"
              className="secondary"
              disabled={page >= result.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
