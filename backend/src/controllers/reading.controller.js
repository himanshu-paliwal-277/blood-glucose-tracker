import { duplicateSlotMessage, MAX_READINGS_PER_DAY } from '../constants/slots.js';
import { AppError } from '../middleware/error.middleware.js';
import {
  countReadingsOnDate,
  deleteReading,
  findReading,
  findSlotReading,
  insertReading,
  listReadings,
  updateReading,
} from '../models/reading.model.js';
import { validateReading } from '../validators/reading.validator.js';
import { isValidISODate, todayISO } from '../utils/dates.js';

function readingId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

async function assertCanSave(userId, parsed, excludeId = null) {
  const count = await countReadingsOnDate(userId, parsed.date, excludeId);
  if (count >= MAX_READINGS_PER_DAY) {
    throw new AppError(400, 'You can add only 4 readings per day.');
  }

  const duplicate = await findSlotReading(userId, parsed.date, parsed.slot, excludeId);
  if (duplicate) {
    throw new AppError(409, duplicateSlotMessage(parsed.slot));
  }
}

export async function getReadings(req, res, next) {
  try {
    const date = String(req.query.date ?? '').trim();
    if (date && !isValidISODate(date)) {
      throw new AppError(400, 'Please choose a valid date.');
    }

    const readings = await listReadings(req.user.id, date || null);
    return res.json({ readings });
  } catch (error) {
    return next(error);
  }
}

export async function getReading(req, res, next) {
  try {
    const id = readingId(req.params.id);
    if (!id) {
      throw new AppError(404, 'Reading not found.');
    }

    const reading = await findReading(id, req.user.id);
    if (!reading) {
      throw new AppError(404, 'Reading not found.');
    }

    return res.json({ reading });
  } catch (error) {
    return next(error);
  }
}

export async function postReading(req, res, next) {
  try {
    const parsed = validateReading(req.body, { today: todayISO() });
    if (typeof parsed === 'string') {
      throw new AppError(400, parsed);
    }

    await assertCanSave(req.user.id, parsed);
    const reading = await insertReading({ userId: req.user.id, ...parsed });
    return res.status(201).json({ reading });
  } catch (error) {
    if (error.code === '23505') {
      return next(new AppError(409, duplicateSlotMessage(req.body?.slot)));
    }
    return next(error);
  }
}

export async function putReading(req, res, next) {
  try {
    const id = readingId(req.params.id);
    if (!id) {
      throw new AppError(404, 'Reading not found.');
    }

    const existing = await findReading(id, req.user.id);
    if (!existing) {
      throw new AppError(404, 'Reading not found.');
    }

    const parsed = validateReading(req.body, { today: todayISO() });
    if (typeof parsed === 'string') {
      throw new AppError(400, parsed);
    }

    await assertCanSave(req.user.id, parsed, id);
    const reading = await updateReading({ id, userId: req.user.id, ...parsed });
    return res.json({ reading });
  } catch (error) {
    if (error.code === '23505') {
      return next(new AppError(409, duplicateSlotMessage(req.body?.slot)));
    }
    return next(error);
  }
}

export async function removeReading(req, res, next) {
  try {
    const id = readingId(req.params.id);
    if (!id) {
      throw new AppError(404, 'Reading not found.');
    }

    const deleted = await deleteReading(id, req.user.id);
    if (!deleted) {
      throw new AppError(404, 'Reading not found.');
    }

    return res.json({ message: 'Reading deleted.' });
  } catch (error) {
    return next(error);
  }
}
