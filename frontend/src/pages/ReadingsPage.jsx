import { useCallback, useEffect, useState } from 'react';
import ReadingForm from '../components/ReadingForm.jsx';
import { SLOTS } from '../constants/slots.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { todayISO } from '../utils/dates.js';
import { validateReading } from '../validators/reading.js';

const today = todayISO();

export default function ReadingsPage() {
  const { token, user } = useAuth();
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState('');
  const [value, setValue] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [readings, setReadings] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  const loadReadings = useCallback(async (selectedDate) => {
    setLoading(true);
    try {
      const data = await api(`/api/readings?date=${selectedDate}`, { token });
      setReadings(data.readings);
    } catch (err) {
      setError(err.message);
      setReadings([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const data = await api(`/api/readings?date=${date}`, { token });
        if (!cancelled) setReadings(data.readings);
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setReadings([]);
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

  function resetForm() {
    setSlot('');
    setValue('');
    setEditingId(null);
    setError('');
  }

  function handleDateChange(nextDate) {
    setDate(nextDate);
    setError('');
  }

  function startEdit(reading) {
    setEditingId(reading.id);
    setSlot(reading.slot);
    setValue(String(reading.value));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const message = validateReading(
      { date, slot, value },
      { today, readings, editingId }
    );
    if (message) {
      setError(message);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const body = { date, slot, value: Number(value) };
      if (editingId) {
        await api(`/api/readings/${editingId}`, { method: 'PUT', token, body });
      } else {
        await api('/api/readings', { method: 'POST', token, body });
      }
      resetForm();
      await loadReadings(date);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(reading) {
    setError('');
    try {
      await api(`/api/readings/${reading.id}`, { method: 'DELETE', token });
      if (editingId === reading.id) resetForm();
      setPendingDelete(null);
      await loadReadings(date);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="readings-layout">
      <ReadingForm
        date={date}
        slot={slot}
        value={value}
        editing={Boolean(editingId)}
        error={error}
        submitting={submitting}
        onDateChange={handleDateChange}
        onSlotChange={setSlot}
        onValueChange={setValue}
        onSubmit={handleSubmit}
        onCancel={resetForm}
      />
      <section className="card">
        <h2>This day</h2>
        <p className="lede">{user.name}, these are your four slots for the selected date.</p>
        {loading ? <p className="status">Loading readings...</p> : null}
        {!loading && readings.length === 0 ? <p className="empty">No readings for this day yet.</p> : null}
        <ul className="slot-list">
          {SLOTS.map((item) => {
            const reading = readings.find((entry) => entry.slot === item.key);
            return (
              <li key={item.key} className="slot-row">
                <div>
                  <p className="slot-name">{item.label}</p>
                  <p className="slot-value">{reading ? `${reading.value} mg/dl` : 'No reading yet'}</p>
                </div>
                {reading && pendingDelete?.id === reading.id ? (
                  <div className="confirm-delete">
                    <p>Delete this {reading.value} mg/dl reading?</p>
                    <div className="button-row">
                      <button type="button" className="button button-danger" onClick={() => handleDelete(reading)}>
                        Delete
                      </button>
                      <button type="button" className="button button-secondary" onClick={() => setPendingDelete(null)}>
                        Keep
                      </button>
                    </div>
                  </div>
                ) : null}
                {reading && pendingDelete?.id !== reading.id ? (
                  <div className="button-row">
                    <button type="button" className="button button-secondary" onClick={() => startEdit(reading)}>
                      Edit
                    </button>
                    <button type="button" className="button button-danger" onClick={() => setPendingDelete(reading)}>
                      Delete
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
