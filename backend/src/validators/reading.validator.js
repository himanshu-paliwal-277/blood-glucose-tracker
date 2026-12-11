import { isSlot } from '../constants/slots.js';
import { isValidISODate } from '../utils/dates.js';

export function validateReading(body, { today }) {
  const rawValue = body?.value;
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return 'Please enter a glucose value.';
  }

  const value = Number(String(rawValue).trim());
  if (!Number.isInteger(value) || value < 40 || value > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  const date = String(body?.date ?? '').trim();
  if (!date) {
    return 'Please choose a date.';
  }
  if (!isValidISODate(date)) {
    return 'Please choose a valid date.';
  }
  if (date > today) {
    return 'Date cannot be in the future.';
  }

  const slot = String(body?.slot ?? '').trim();
  if (!isSlot(slot)) {
    return 'Please choose a valid time slot.';
  }

  return { date, slot, value };
}

export function validateReportDate(value) {
  const date = String(value ?? '').trim();
  if (!date) {
    return 'Please choose a date.';
  }
  if (!isValidISODate(date)) {
    return 'Please choose a valid date.';
  }
  return { date };
}
