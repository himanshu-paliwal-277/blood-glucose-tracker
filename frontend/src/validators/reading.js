import { duplicateSlotMessage, SLOTS } from '../constants/slots.js';

export function validateReading({ date, slot, value }, { today, readings, editingId }) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const numeric = Number(String(value).trim());
  if (!Number.isInteger(numeric) || numeric < 40 || numeric > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  if (!date) {
    return 'Please choose a date.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return 'Please choose a valid date.';
  }
  if (date > today) {
    return 'Date cannot be in the future.';
  }

  if (!SLOTS.some((item) => item.key === slot)) {
    return 'Please choose a valid time slot.';
  }

  const others = readings.filter((reading) => reading.id !== editingId);
  if (!editingId && others.length >= 4) {
    return 'You can add only 4 readings per day.';
  }
  if (others.some((reading) => reading.slot === slot)) {
    return duplicateSlotMessage(slot);
  }

  return '';
}
