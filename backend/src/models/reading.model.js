import { slotLabel } from '../constants/slots.js';
import { pool } from '../config/db.js';

const READING_COLUMNS = `
  id,
  to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
  slot,
  value,
  created_at,
  updated_at
`;

const SLOT_ORDER = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 5
  END
`;

function mapReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: slotLabel(row.slot),
    value: row.value,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listReadings(userId, date) {
  const params = [userId];
  let dateClause = '';
  if (date) {
    params.push(date);
    dateClause = 'AND reading_date = $2::date';
  }

  const result = await pool.query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE user_id = $1
     ${dateClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER}`,
    params
  );
  return result.rows.map(mapReading);
}

export async function listReadingsInRange(userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2::date AND $3::date
     ORDER BY reading_date ASC, ${SLOT_ORDER}`,
    [userId, startDate, endDate]
  );
  return result.rows.map(mapReading);
}

export async function findReading(id, userId) {
  const result = await pool.query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return result.rows[0] ? mapReading(result.rows[0]) : null;
}

export async function findSlotReading(userId, date, slot, excludeId = null) {
  const params = [userId, date, slot];
  let excludeClause = '';
  if (excludeId) {
    params.push(excludeId);
    excludeClause = 'AND id <> $4';
  }

  const result = await pool.query(
    `SELECT id
     FROM readings
     WHERE user_id = $1
       AND reading_date = $2::date
       AND slot = $3
       ${excludeClause}`,
    params
  );
  return result.rows[0] || null;
}

export async function countReadingsOnDate(userId, date, excludeId = null) {
  const params = [userId, date];
  let excludeClause = '';
  if (excludeId) {
    params.push(excludeId);
    excludeClause = 'AND id <> $3';
  }

  const result = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1
       AND reading_date = $2::date
       ${excludeClause}`,
    params
  );
  return result.rows[0].count;
}

export async function insertReading({ userId, date, slot, value }) {
  const result = await pool.query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_COLUMNS}`,
    [userId, date, slot, value]
  );
  return mapReading(result.rows[0]);
}

export async function updateReading({ id, userId, date, slot, value }) {
  const result = await pool.query(
    `UPDATE readings
     SET reading_date = $3,
         slot = $4,
         value = $5,
         updated_at = NOW()
     WHERE id = $1 AND user_id = $2
     RETURNING ${READING_COLUMNS}`,
    [id, userId, date, slot, value]
  );
  return result.rows[0] ? mapReading(result.rows[0]) : null;
}

export async function deleteReading(id, userId) {
  const result = await pool.query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return result.rowCount > 0;
}

export async function summarizeReadings(userId, startDate, endDate) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MIN(value)::int AS lowest,
            MAX(value)::int AS highest,
            ROUND(AVG(value)::numeric, 1) AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2::date AND $3::date`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];
  const count = row.count || 0;
  if (count === 0) {
    return { highest: null, lowest: null, average: null, count: 0 };
  }

  return {
    highest: Number(row.highest),
    lowest: Number(row.lowest),
    average: Number(row.average),
    count,
  };
}
