const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

const SLOT_KEYS = SLOTS.map((s) => s.key);
const SLOT_LABELS = Object.fromEntries(SLOTS.map((s) => [s.key, s.label]));
const MAX_READINGS_PER_DAY = SLOTS.length; // 4

module.exports = { SLOTS, SLOT_KEYS, SLOT_LABELS, MAX_READINGS_PER_DAY };
