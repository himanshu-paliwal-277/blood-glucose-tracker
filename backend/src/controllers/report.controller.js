import { AppError } from '../middleware/error.middleware.js';
import { listReadingsInRange, summarizeReadings } from '../models/reading.model.js';
import { validateReportDate } from '../validators/reading.validator.js';
import { formatDisplayRange, reportPeriod } from '../utils/dates.js';

const REPORTS = {
  daily: {
    emptyMessage: 'No readings for this day.',
    includeReadings: true,
  },
  'month-to-date': {
    emptyMessage: 'No readings from the start of the month to this date.',
    includeReadings: false,
  },
  monthly: {
    emptyMessage: 'No readings for the previous month.',
    includeReadings: false,
  },
};

export function getReport(type) {
  return async function report(req, res, next) {
    try {
      const definition = REPORTS[type];
      const parsed = validateReportDate(req.query.date);
      if (typeof parsed === 'string') {
        throw new AppError(400, parsed);
      }

      const period = reportPeriod(type, parsed.date);
      const summary = await summarizeReadings(req.user.id, period.startDate, period.endDate);
      const isEmpty = summary.count === 0;

      const payload = {
        report: type,
        date: parsed.date,
        startDate: period.startDate,
        endDate: period.endDate,
        label: formatDisplayRange(period.startDate, period.endDate),
        isEmpty,
        message: isEmpty ? definition.emptyMessage : null,
        summary,
      };

      if (definition.includeReadings) {
        payload.readings = await listReadingsInRange(req.user.id, period.startDate, period.endDate);
      }

      return res.json(payload);
    } catch (error) {
      return next(error);
    }
  };
}
