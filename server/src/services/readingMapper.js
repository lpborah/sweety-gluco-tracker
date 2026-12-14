const { SLOT_LABELS } = require('../utils/slots');

// SQL snippet that sorts slots in the order of the day.
const SLOT_ORDER_SQL = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  ELSE 4 END`;

function toReadingDto(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: SLOT_LABELS[row.slot],
    value: row.value,
  };
}

module.exports = { SLOT_ORDER_SQL, toReadingDto };
