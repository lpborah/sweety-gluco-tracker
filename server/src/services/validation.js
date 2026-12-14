// Pure validation rules (no database, no HTTP) so they are easy to unit test.
const { isValidDateString } = require('../utils/dates');
const { SLOT_KEYS, SLOT_LABELS, MAX_READINGS_PER_DAY } = require('../utils/slots');

const MIN_VALUE = 40;
const MAX_VALUE = 600;

const MESSAGES = {
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  slotRequired: 'Please choose a time slot.',
  slotInvalid: 'Please choose a valid time slot.',
  dateRequired: 'Please choose a date.',
  dateInvalid: 'Please enter a valid date.',
  dateFuture: 'Date cannot be in the future.',
  maxPerDay: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,
  duplicateSlot: (slot) => {
    const label = SLOT_LABELS[slot];
    const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
    return `You already have ${article} ${label} reading for this date.`;
  },
};

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// Accepts 120, "120" and " 120 ". Rejects 120.5, "12a", NaN, true, [] ...
function parseValue(raw) {
  if (isBlank(raw)) return { error: MESSAGES.valueRequired };

  let n;
  if (typeof raw === 'number') n = raw;
  else if (typeof raw === 'string' && /^-?\d+$/.test(raw.trim())) n = Number(raw.trim());
  else return { error: MESSAGES.valueRange };

  if (!Number.isInteger(n) || n < MIN_VALUE || n > MAX_VALUE) {
    return { error: MESSAGES.valueRange };
  }
  return { value: n };
}

// `today` is a YYYY-MM-DD string in the app's time zone.
function validateReadingInput(body, today) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = {};

  const parsed = parseValue(input.value);
  if (parsed.error) errors.value = parsed.error;

  if (isBlank(input.slot)) errors.slot = MESSAGES.slotRequired;
  else if (!SLOT_KEYS.includes(input.slot)) errors.slot = MESSAGES.slotInvalid;

  const date = typeof input.date === 'string' ? input.date.trim() : input.date;
  if (isBlank(date)) errors.date = MESSAGES.dateRequired;
  else if (!isValidDateString(date)) errors.date = MESSAGES.dateInvalid;
  else if (date > today) errors.date = MESSAGES.dateFuture; // ISO dates compare correctly as strings

  if (Object.keys(errors).length > 0) return { errors, data: null };
  return { errors, data: { value: parsed.value, slot: input.slot, date } };
}

// Rules that depend on what is already saved for that day.
// existingSlots = slots already used on the target date (excluding the reading being edited).
function checkDayRules({ existingSlots, slot }) {
  if (existingSlots.length >= MAX_READINGS_PER_DAY) {
    return { field: 'date', message: MESSAGES.maxPerDay };
  }
  if (existingSlots.includes(slot)) {
    return { field: 'slot', message: MESSAGES.duplicateSlot(slot) };
  }
  return null;
}

module.exports = {
  MESSAGES,
  MIN_VALUE,
  MAX_VALUE,
  parseValue,
  validateReadingInput,
  checkDayRules,
};
