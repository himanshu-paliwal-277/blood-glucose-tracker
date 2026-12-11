import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDisplayRange, reportPeriod } from '../src/utils/dates.js';

test('report periods match the 15 Oct 2026 example', () => {
  const selected = '2026-10-15';

  const daily = reportPeriod('daily', selected);
  const monthToDate = reportPeriod('month-to-date', selected);
  const monthly = reportPeriod('monthly', selected);

  assert.deepEqual(daily, { startDate: '2026-10-15', endDate: '2026-10-15' });
  assert.equal(formatDisplayRange(daily.startDate, daily.endDate), '15 Oct 2026');

  assert.deepEqual(monthToDate, { startDate: '2026-10-01', endDate: '2026-10-15' });
  assert.equal(formatDisplayRange(monthToDate.startDate, monthToDate.endDate), '1 Oct – 15 Oct 2026');

  assert.deepEqual(monthly, { startDate: '2026-09-01', endDate: '2026-09-30' });
  assert.equal(formatDisplayRange(monthly.startDate, monthly.endDate), '1 Sep – 30 Sep 2026');
});

test('monthly report uses the previous month across a year boundary', () => {
  const monthly = reportPeriod('monthly', '2026-01-15');
  assert.deepEqual(monthly, { startDate: '2025-12-01', endDate: '2025-12-31' });
  assert.equal(formatDisplayRange(monthly.startDate, monthly.endDate), '1 Dec – 31 Dec 2025');
});

test('monthly report includes 29 Feb in a leap year', () => {
  const monthly = reportPeriod('monthly', '2024-03-10');
  assert.deepEqual(monthly, { startDate: '2024-02-01', endDate: '2024-02-29' });
});
