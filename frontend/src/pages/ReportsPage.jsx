import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { todayISO } from '../utils/dates.js';

const today = todayISO();

const REPORTS = [
  { key: 'daily', title: 'Daily', path: '/api/reports/daily' },
  { key: 'month-to-date', title: 'Month-to-date', path: '/api/reports/month-to-date' },
  { key: 'monthly', title: 'Monthly', path: '/api/reports/monthly' },
];

function formatStat(value, digits = 0) {
  if (value === null || value === undefined) return '—';
  return Number(value).toFixed(digits);
}

export default function ReportsPage() {
  const { token } = useAuth();
  const [date, setDate] = useState(today);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      try {
        const results = await Promise.all(
          REPORTS.map(async (report) => {
            const data = await api(`${report.path}?date=${date}`, { token });
            return { ...report, ...data };
          })
        );
        if (!cancelled) setReports(results);
      } catch (err) {
        if (!cancelled) {
          setReports([]);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [date, token]);

  return (
    <section>
      <div className="card report-toolbar">
        <div>
          <h1>Reports</h1>
          <p className="lede">Highest, lowest, and average for the selected date.</p>
        </div>
        <label>
          Selected date
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>

      {error ? <p className="error" role="alert">{error}</p> : null}
      {loading ? <p className="status">Loading reports...</p> : null}

      <div className="report-grid">
        {reports.map((report) => (
          <article key={report.key} className="card">
            <h2>{report.title}</h2>
            <p className="lede">{report.label}</p>
            {report.isEmpty ? (
              <p className="empty">{report.message}</p>
            ) : (
              <>
                <dl className="stats">
                  <div>
                    <dt>Highest</dt>
                    <dd>{formatStat(report.summary.highest)} mg/dl</dd>
                  </div>
                  <div>
                    <dt>Lowest</dt>
                    <dd>{formatStat(report.summary.lowest)} mg/dl</dd>
                  </div>
                  <div>
                    <dt>Average</dt>
                    <dd>{formatStat(report.summary.average, 1)} mg/dl</dd>
                  </div>
                  <div>
                    <dt>Readings</dt>
                    <dd>{report.summary.count}</dd>
                  </div>
                </dl>
                {report.readings ? (
                  <ul className="report-readings">
                    {report.readings.map((reading) => (
                      <li key={reading.id}>
                        <span>{reading.slotLabel}</span>
                        <strong>{reading.value} mg/dl</strong>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
