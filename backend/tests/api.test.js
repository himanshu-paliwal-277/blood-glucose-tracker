import assert from 'node:assert/strict';
import { once } from 'node:events';
import test, { after, before } from 'node:test';
import app from '../src/app.js';
import { duplicateSlotMessage } from '../src/constants/slots.js';
import { pool } from '../src/config/db.js';
import { initDatabase } from '../src/database/initDb.js';
import { formatDisplayRange, reportPeriod, todayISO } from '../src/utils/dates.js';

let server;
let baseUrl;

before(async () => {
  await initDatabase();
  server = app.listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await pool.query(`DELETE FROM users WHERE email LIKE 'phase2-%@sweety.test'`);
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await pool.end();
});

async function api(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

async function register(name) {
  const email = `phase2-${Date.now()}-${Math.random().toString(16).slice(2)}@sweety.test`;
  const response = await api('/api/auth/register', {
    method: 'POST',
    body: { name, email, password: 'password123' },
  });
  assert.equal(response.status, 201);
  return { ...response.body.user, token: response.body.token };
}

async function removeUser(id) {
  await pool.query('DELETE FROM users WHERE id = $1', [id]);
}

function expectedSummary(readings) {
  if (readings.length === 0) {
    return { highest: null, lowest: null, average: null, count: 0 };
  }
  const values = readings.map((reading) => reading.value);
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((total / values.length) * 10) / 10,
    count: values.length,
  };
}

test('reading validation returns the required messages', async () => {
  const user = await register('Validation');
  try {
    const today = todayISO();
    const tomorrow = new Date(`${today}T00:00:00Z`);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const future = tomorrow.toISOString().slice(0, 10);

    const cases = [
      [{ date: today, slot: 'after_lunch' }, 400, 'Please enter a glucose value.'],
      [{ date: today, slot: 'after_lunch', value: '' }, 400, 'Please enter a glucose value.'],
      [{ date: today, slot: 'after_lunch', value: 39 }, 400, 'Value must be between 40 and 600 mg/dl.'],
      [{ date: today, slot: 'after_lunch', value: 601 }, 400, 'Value must be between 40 and 600 mg/dl.'],
      [{ date: today, slot: 'after_lunch', value: 100.5 }, 400, 'Value must be between 40 and 600 mg/dl.'],
      [{ date: future, slot: 'after_lunch', value: 120 }, 400, 'Date cannot be in the future.'],
    ];

    for (const [body, status, message] of cases) {
      const response = await api('/api/readings', { method: 'POST', token: user.token, body });
      assert.equal(response.status, status);
      assert.equal(response.body.message, message);
    }

    const created = await api('/api/readings', {
      method: 'POST',
      token: user.token,
      body: { date: today, slot: 'after_lunch', value: '140' },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.reading.value, 140);
    assert.equal(created.body.reading.slotLabel, 'After lunch');
  } finally {
    await removeUser(user.id);
  }
});

test('a day allows one reading per slot and at most four readings', async () => {
  const user = await register('Limits');
  try {
    const today = todayISO();
    const first = await api('/api/readings', {
      method: 'POST',
      token: user.token,
      body: { date: today, slot: 'after_lunch', value: 130 },
    });
    assert.equal(first.status, 201);

    const duplicate = await api('/api/readings', {
      method: 'POST',
      token: user.token,
      body: { date: today, slot: 'after_lunch', value: 150 },
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.body.message, 'You already have an After lunch reading for this date.');
    assert.equal(duplicateSlotMessage('after_lunch'), duplicate.body.message);

    for (const slot of ['morning_fasting', 'after_breakfast', 'after_dinner']) {
      const response = await api('/api/readings', {
        method: 'POST',
        token: user.token,
        body: { date: today, slot, value: 100 },
      });
      assert.equal(response.status, 201);
    }

    const fifth = await api('/api/readings', {
      method: 'POST',
      token: user.token,
      body: { date: today, slot: 'after_lunch', value: 160 },
    });
    assert.equal(fifth.status, 400);
    assert.equal(fifth.body.message, 'You can add only 4 readings per day.');
  } finally {
    await removeUser(user.id);
  }
});

test('users can edit and delete only their own readings', async () => {
  const owner = await register('Owner');
  const other = await register('Other');
  try {
    const today = todayISO();
    const created = await api('/api/readings', {
      method: 'POST',
      token: owner.token,
      body: { date: today, slot: 'morning_fasting', value: 99 },
    });
    const id = created.body.reading.id;

    const hidden = await api('/api/readings', { token: other.token });
    assert.equal(hidden.status, 200);
    assert.deepEqual(hidden.body.readings, []);

    const denied = await api(`/api/readings/${id}`, { token: other.token });
    assert.equal(denied.status, 404);

    const updated = await api(`/api/readings/${id}`, {
      method: 'PUT',
      token: owner.token,
      body: { date: today, slot: 'after_dinner', value: 188 },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.reading.value, 188);
    assert.equal(updated.body.reading.slot, 'after_dinner');

    const blocked = await api(`/api/readings/${id}`, {
      method: 'DELETE',
      token: other.token,
    });
    assert.equal(blocked.status, 404);

    const removed = await api(`/api/readings/${id}`, {
      method: 'DELETE',
      token: owner.token,
    });
    assert.equal(removed.status, 200);

    const listed = await api('/api/readings', { token: owner.token });
    assert.deepEqual(listed.body.readings, []);
  } finally {
    await removeUser(owner.id);
    await removeUser(other.id);
  }
});

test('moving a reading onto a full day is rejected', async () => {
  const user = await register('Move');
  try {
    const today = todayISO();
    const [year, month, day] = today.split('-').map(Number);
    const earlier = new Date(Date.UTC(year, month - 1, day - 3)).toISOString().slice(0, 10);

    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      const response = await api('/api/readings', {
        method: 'POST',
        token: user.token,
        body: { date: today, slot, value: 120 },
      });
      assert.equal(response.status, 201);
    }

    const otherDay = await api('/api/readings', {
      method: 'POST',
      token: user.token,
      body: { date: earlier, slot: 'morning_fasting', value: 110 },
    });
    assert.equal(otherDay.status, 201);

    const moved = await api(`/api/readings/${otherDay.body.reading.id}`, {
      method: 'PUT',
      token: user.token,
      body: { date: today, slot: 'after_lunch', value: 110 },
    });
    assert.equal(moved.status, 400);
    assert.equal(moved.body.message, 'You can add only 4 readings per day.');
  } finally {
    await removeUser(user.id);
  }
});

test('reports return summary, daily readings, and an empty state', async () => {
  const user = await register('Reports');
  try {
    const today = todayISO();
    const monthly = reportPeriod('monthly', today);
    const monthToDate = reportPeriod('month-to-date', today);
    const saved = [];

    async function add(date, slot, value) {
      const response = await api('/api/readings', {
        method: 'POST',
        token: user.token,
        body: { date, slot, value },
      });
      assert.equal(response.status, 201, JSON.stringify(response.body));
      saved.push({ date, value });
    }

    await add(monthly.startDate, 'morning_fasting', 40);
    await add(monthly.startDate, 'after_breakfast', 600);
    await add(monthly.startDate, 'after_lunch', 100);
    await add(today, 'after_dinner', 180);
    if (monthToDate.startDate !== today) {
      await add(monthToDate.startDate, 'morning_fasting', 90);
    }

    const daily = await api(`/api/reports/daily?date=${today}`, { token: user.token });
    const dailyRows = saved.filter((reading) => reading.date === today);
    assert.equal(daily.status, 200);
    assert.equal(daily.body.label, formatDisplayRange(today, today));
    assert.equal(daily.body.isEmpty, false);
    assert.deepEqual(daily.body.summary, expectedSummary(dailyRows));
    assert.equal(daily.body.readings.length, dailyRows.length);
    assert.ok(daily.body.readings.every((reading) => reading.slotLabel && reading.date === today));

    const toDate = await api(`/api/reports/month-to-date?date=${today}`, { token: user.token });
    const toDateRows = saved.filter((reading) => reading.date >= monthToDate.startDate && reading.date <= monthToDate.endDate);
    assert.equal(toDate.status, 200);
    assert.equal(toDate.body.startDate, monthToDate.startDate);
    assert.equal(toDate.body.endDate, today);
    assert.equal(toDate.body.readings, undefined);
    assert.deepEqual(toDate.body.summary, expectedSummary(toDateRows));

    const previous = await api(`/api/reports/monthly?date=${today}`, { token: user.token });
    const previousRows = saved.filter((reading) => reading.date >= monthly.startDate && reading.date <= monthly.endDate);
    assert.equal(previous.status, 200);
    assert.equal(previous.body.startDate, monthly.startDate);
    assert.equal(previous.body.endDate, monthly.endDate);
    assert.deepEqual(previous.body.summary, expectedSummary(previousRows));
    assert.equal(previous.body.summary.highest, 600);
    assert.equal(previous.body.summary.lowest, 40);
    assert.equal(previous.body.summary.average, 246.7);

    const empty = await api('/api/reports/daily?date=2020-06-15', { token: user.token });
    assert.equal(empty.status, 200);
    assert.equal(empty.body.isEmpty, true);
    assert.equal(empty.body.message, 'No readings for this day.');
    assert.deepEqual(empty.body.summary, expectedSummary([]));
    assert.deepEqual(empty.body.readings, []);

    const missing = await api('/api/reports/daily', { token: user.token });
    assert.equal(missing.status, 400);
    assert.equal(missing.body.message, 'Please choose a date.');

    const guest = await api(`/api/reports/daily?date=${today}`);
    assert.equal(guest.status, 401);
  } finally {
    await removeUser(user.id);
  }
});

