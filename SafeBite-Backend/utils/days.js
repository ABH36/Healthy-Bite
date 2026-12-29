const DAY_MS = 24 * 60 * 60 * 1000;

const localDay = (date, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);

// Accepts only days that exist: 2026-02-30 is refused
const isDay = (value) => typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

const addDays = (day, count) => new Date(Date.parse(day) + count * DAY_MS).toISOString().slice(0, 10);

module.exports = { DAY_MS, localDay, isDay, addDays };
