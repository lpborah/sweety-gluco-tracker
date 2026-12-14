const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { getReportRanges, computeStats } = require('../src/services/reports');
const { previousMonthRange, addDays, isValidDateString } = require('../src/utils/dates');

describe('getReportRanges', () => {
  it('matches the example in the brief (selected date 15 Oct 2026)', () => {
    assert.deepEqual(getReportRanges('2026-10-15'), {
      daily: { from: '2026-10-15', to: '2026-10-15' },
      monthToDate: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  it('month-to-date on the 1st is just that one day', () => {
    assert.deepEqual(getReportRanges('2026-10-01').monthToDate, { from: '2026-10-01', to: '2026-10-01' });
  });

  it('previous month rolls back over a year boundary', () => {
    assert.deepEqual(previousMonthRange('2027-01-10'), { from: '2026-12-01', to: '2026-12-31' });
  });

  it('previous month handles short months and leap years', () => {
    assert.deepEqual(previousMonthRange('2026-03-05'), { from: '2026-02-01', to: '2026-02-28' });
    assert.deepEqual(previousMonthRange('2028-03-05'), { from: '2028-02-01', to: '2028-02-29' });
    assert.deepEqual(previousMonthRange('2026-05-31'), { from: '2026-04-01', to: '2026-04-30' });
  });
});

describe('computeStats', () => {
  it('returns highest, lowest, average and count', () => {
    assert.deepEqual(computeStats([100, 150, 200]), { count: 3, highest: 200, lowest: 100, average: 150 });
  });

  it('rounds the average to 1 decimal place', () => {
    assert.equal(computeStats([100, 101, 101]).average, 100.7); // 100.666...
    assert.equal(computeStats([100, 100, 101, 100]).average, 100.3); // 100.25 rounds up
    assert.equal(computeStats([97]).average, 97);
  });

  it('gives an empty result when there are no readings', () => {
    assert.deepEqual(computeStats([]), { count: 0, highest: null, lowest: null, average: null });
  });
});

describe('date helpers', () => {
  it('addDays moves across month ends', () => {
    assert.equal(addDays('2026-09-30', 1), '2026-10-01');
    assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  });

  it('isValidDateString rejects impossible dates', () => {
    assert.equal(isValidDateString('2026-02-29'), false);
    assert.equal(isValidDateString('2028-02-29'), true);
  });
});
