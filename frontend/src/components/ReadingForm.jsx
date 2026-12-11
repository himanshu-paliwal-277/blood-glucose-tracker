import { SLOTS } from '../constants/slots.js';

export default function ReadingForm({
  date,
  slot,
  value,
  editing,
  error,
  submitting,
  onDateChange,
  onSlotChange,
  onValueChange,
  onSubmit,
  onCancel,
}) {
  return (
    <section className="card">
      <h1>{editing ? 'Edit reading' : 'Add reading'}</h1>
      <p className="lede">Up to 4 readings a day, one for each time slot. Values are in mg/dl.</p>
      <form onSubmit={onSubmit} className="form" noValidate>
        <label>
          Date
          <input type="date" value={date} onChange={(event) => onDateChange(event.target.value)} />
        </label>
        <label>
          Time slot
          <select value={slot} onChange={(event) => onSlotChange(event.target.value)}>
            <option value="">Choose a slot</option>
            {SLOTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Glucose value (mg/dl)
          <input
            type="number"
            inputMode="numeric"
            min="40"
            max="600"
            step="1"
            value={value}
            onChange={(event) => onValueChange(event.target.value)}
          />
        </label>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <div className="button-row">
          <button type="submit" className="button" disabled={submitting}>
            {submitting ? 'Saving...' : editing ? 'Save changes' : 'Add reading'}
          </button>
          {editing ? (
            <button type="button" className="button button-secondary" onClick={onCancel}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
