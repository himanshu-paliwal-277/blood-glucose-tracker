export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const MAX_READINGS_PER_DAY = 4;

const SLOT_BY_KEY = new Map(SLOTS.map((slot) => [slot.key, slot]));

export function isSlot(key) {
  return SLOT_BY_KEY.has(key);
}

export function slotLabel(key) {
  return SLOT_BY_KEY.get(key)?.label || String(key || '');
}

export function duplicateSlotMessage(key) {
  const label = slotLabel(key);
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}
