function timeZone() {
  return process.env.APP_TIMEZONE || 'Asia/Kolkata';
}

export function todayISO(zone = timeZone()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function partsOf(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return { day, monthName: MONTHS[month - 1], year };
}

export function formatDisplayDate(isoDate) {
  const { day, monthName, year } = partsOf(isoDate);
  return `${day} ${monthName} ${year}`;
}

export function formatDisplayRange(startDate, endDate) {
  if (startDate === endDate) {
    return formatDisplayDate(startDate);
  }

  const start = partsOf(startDate);
  const end = partsOf(endDate);
  if (start.year === end.year) {
    return `${start.day} ${start.monthName} – ${end.day} ${end.monthName} ${end.year}`;
  }

  return `${start.day} ${start.monthName} ${start.year} – ${end.day} ${end.monthName} ${end.year}`;
}

export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return toISODate(date);
}

export function reportPeriod(type, selectedDate) {
  if (type === 'daily') {
    return { startDate: selectedDate, endDate: selectedDate };
  }

  if (type === 'month-to-date') {
    return {
      startDate: `${selectedDate.slice(0, 8)}01`,
      endDate: selectedDate,
    };
  }

  if (type === 'monthly') {
    const [year, month] = selectedDate.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 2, 1));
    const end = new Date(Date.UTC(year, month - 1, 0));
    return { startDate: toISODate(start), endDate: toISODate(end) };
  }

  return null;
}

function toISODate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
