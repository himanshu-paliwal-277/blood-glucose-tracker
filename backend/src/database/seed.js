import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { initDatabase } from './initDb.js';
import { insertReading } from '../models/reading.model.js';
import { createUser, findUserByEmail, updateUserAuth } from '../models/user.model.js';
import { addDays, reportPeriod, todayISO } from '../utils/dates.js';

const DEMO_EMAIL = 'demo@sweety.test';
const DEMO_PASSWORD = 'password123';
const DEMO_NAME = 'Demo Patient';

function planReading(planned, date, slot, value) {
  planned.set(`${date}|${slot}`, { date, slot, value });
}

async function seed() {
  await initDatabase();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  let user = await findUserByEmail(DEMO_EMAIL);

  if (!user) {
    user = await createUser({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      passwordHash,
    });
  } else {
    await updateUserAuth({
      id: user.id,
      name: DEMO_NAME,
      passwordHash,
    });
  }

  await pool.query('DELETE FROM readings WHERE user_id = $1', [user.id]);

  const today = todayISO();
  const monthStart = `${today.slice(0, 8)}01`;
  const previousMonth = reportPeriod('monthly', today);
  const laterInPreviousMonth = addDays(previousMonth.startDate, 14);
  const yesterday = addDays(today, -1);
  const planned = new Map();

  planReading(planned, previousMonth.startDate, 'morning_fasting', 88);
  planReading(planned, previousMonth.startDate, 'after_breakfast', 145);
  planReading(planned, previousMonth.startDate, 'after_lunch', 132);
  planReading(planned, previousMonth.startDate, 'after_dinner', 168);
  planReading(planned, laterInPreviousMonth, 'morning_fasting', 92);
  planReading(planned, laterInPreviousMonth, 'after_lunch', 210);
  planReading(planned, monthStart, 'morning_fasting', 101);
  planReading(planned, monthStart, 'after_dinner', 176);
  planReading(planned, today, 'morning_fasting', 97);
  planReading(planned, today, 'after_breakfast', 154);
  planReading(planned, yesterday, 'morning_fasting', 110);
  planReading(planned, yesterday, 'after_breakfast', 160);
  planReading(planned, yesterday, 'after_lunch', 148);
  planReading(planned, yesterday, 'after_dinner', 188);

  for (const reading of planned.values()) {
    await insertReading({ userId: user.id, ...reading });
  }

  console.log('Demo user ready.');
  console.log(`Email: ${DEMO_EMAIL}`);
  console.log(`Password: ${DEMO_PASSWORD}`);
  console.log(`Readings: ${planned.size}`);
}

seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
