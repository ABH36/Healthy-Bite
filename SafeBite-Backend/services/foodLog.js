const { addDays, localDay } = require('../utils/days');

const KEEP_DAYS = 90; // the privacy policy promises this

// Days in a row with at least one entry
const updateStreak = (user, today, timeZone) => {
    const last = user.lastLogDate && localDay(user.lastLogDate, timeZone);
    if (last === today) return;
    user.currentStreak = last === addDays(today, -1) ? user.currentStreak + 1 : 1;
    user.bestStreak = Math.max(user.bestStreak, user.currentStreak);
};

// Adds what was eaten to today's list. The caller saves the user.
const addToLog = (user, entry, timeZone, now = new Date()) => {
    const today = localDay(now, timeZone);
    updateStreak(user, today, timeZone);
    user.lastLogDate = now;

    if (!user.dailyLog.some(day => day.date === today)) user.dailyLog.push({ date: today, products: [] });
    const day = user.dailyLog.find(d => d.date === today);
    day.products.push(entry);

    const oldest = addDays(today, -KEEP_DAYS);
    for (const old of user.dailyLog.filter(d => d.date < oldest)) old.deleteOne();
    return day;
};

module.exports = { addToLog };
