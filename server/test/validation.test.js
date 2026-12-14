const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { validateReadingInput, checkDayRules, parseValue } = require('../src/services/validation');

const TODAY = '2026-10-15';
const valid = { value: 120, slot: 'morning', date: '2026-10-15' };

describe('parseValue', () => {
  it('requires a value', () => {
    for (const empty of [undefined, null, '', '   ']) {
      assert.equal(parseValue(empty).error, 'Please enter a glucose value.');
    }
  });

  it('accepts whole numbers from 40 to 600, as numbers or digit strings', () => {
    assert.equal(parseValue(40).value, 40);
    assert.equal(parseValue(600).value, 600);
    assert.equal(parseValue('120').value, 120);
    assert.equal(parseValue(' 120 ').value, 120);
  });

  it('rejects out of range, decimals and non-numbers', () => {
    const message = 'Value must be between 40 and 600 mg/dl.';
    for (const bad of [39, 601, 0, -5, '39', 120.5, '120.5', 'abc', '12a', NaN, Infinity, true, []]) {
      assert.equal(parseValue(bad).error, message, `expected ${JSON.stringify(bad)} to be rejected`);
    }
  });
});

describe('validateReadingInput', () => {
  it('accepts a valid reading and returns cleaned data', () => {
    const { errors, data } = validateReadingInput({ ...valid, value: '135' }, TODAY);
    assert.deepEqual(errors, {});
    assert.deepEqual(data, { value: 135, slot: 'morning', date: '2026-10-15' });
  });

  it('allows today and past dates', () => {
    assert.ok(validateReadingInput({ ...valid, date: '2026-10-15' }, TODAY).data);
    assert.ok(validateReadingInput({ ...valid, date: '2025-01-01' }, TODAY).data);
  });

  it('rejects a date in the future', () => {
    const { errors, data } = validateReadingInput({ ...valid, date: '2026-10-16' }, TODAY);
    assert.equal(data, null);
    assert.equal(errors.date, 'Date cannot be in the future.');
  });

  it('rejects missing or impossible dates', () => {
    assert.equal(validateReadingInput({ ...valid, date: '' }, TODAY).errors.date, 'Please choose a date.');
    for (const bad of ['15-10-2026', '2026-02-30', '2026-13-01', 'tomorrow']) {
      assert.equal(validateReadingInput({ ...valid, date: bad }, TODAY).errors.date, 'Please enter a valid date.');
    }
  });

  it('rejects a missing or unknown slot', () => {
    assert.equal(validateReadingInput({ ...valid, slot: undefined }, TODAY).errors.slot, 'Please choose a time slot.');
    assert.equal(validateReadingInput({ ...valid, slot: 'midnight' }, TODAY).errors.slot, 'Please choose a valid time slot.');
  });

  it('reports every problem at once, and copes with a missing body', () => {
    const { errors } = validateReadingInput({ value: '', slot: '', date: '' }, TODAY);
    assert.deepEqual(Object.keys(errors), ['value', 'slot', 'date']);
    assert.equal(validateReadingInput(undefined, TODAY).data, null);
  });
});

describe('checkDayRules', () => {
  it('allows a slot that is still free', () => {
    assert.equal(checkDayRules({ existingSlots: ['morning'], slot: 'after_lunch' }), null);
  });

  it('blocks a second reading for the same slot', () => {
    const result = checkDayRules({ existingSlots: ['after_lunch'], slot: 'after_lunch' });
    assert.equal(result.message, 'You already have an After lunch reading for this date.');
    assert.equal(result.field, 'slot');
  });

  it('uses "a" instead of "an" where the label needs it', () => {
    const result = checkDayRules({ existingSlots: ['morning'], slot: 'morning' });
    assert.equal(result.message, 'You already have a Morning (fasting) reading for this date.');
  });

  it('blocks a fifth reading on the same day', () => {
    const all = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
    const result = checkDayRules({ existingSlots: all, slot: 'morning' });
    assert.equal(result.message, 'You can add only 4 readings per day.');
  });
});
