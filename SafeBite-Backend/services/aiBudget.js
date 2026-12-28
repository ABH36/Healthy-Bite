const AiBudget = require('../models/AiBudget');

const DAILY_READS = 10;
const DEFAULT_MONTHLY_USD = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

class LimitReached extends Error {
    constructor(code) { super(code); this.code = code; }
}

const monthlyLimit = () => {
    const usd = Number(process.env.AI_MONTHLY_LIMIT_USD || DEFAULT_MONTHLY_USD);
    return (usd >= 0 ? usd : 0) * 1e6; // a typing mistake must not mean "no limit"
};

// Adds to a counter only while it stays within the limit. One atomic step, so parallel requests cannot pass it.
const take = async (_id, field, amount, limit, expiresAt) => {
    if (amount > limit) return false;
    await AiBudget.updateOne({ _id }, { $setOnInsert: { expiresAt } }, { upsert: true })
        .catch(err => { if (err.code !== 11000) throw err; }); // a parallel request created it
    const { modifiedCount } = await AiBudget.updateOne({ _id, [field]: { $lte: limit - amount } }, { $inc: { [field]: amount } });
    return modifiedCount === 1;
};

// Reserves the highest possible cost first. Returns a function that books the real cost.
const reserve = async (userId, microUsd, now = new Date()) => {
    const day = `day:${now.toISOString().slice(0, 10)}:${userId}`;
    const month = `month:${now.toISOString().slice(0, 7)}`;
    if (!await take(day, 'reads', 1, DAILY_READS, new Date(now.getTime() + 2 * DAY_MS))) throw new LimitReached('DAILY_LIMIT');
    if (!await take(month, 'microUsd', microUsd, monthlyLimit(), new Date(now.getTime() + 400 * DAY_MS))) {
        await AiBudget.updateOne({ _id: day }, { $inc: { reads: -1 } });
        throw new LimitReached('MONTHLY_LIMIT');
    }
    return (actual) => AiBudget.updateOne({ _id: month }, { $inc: { microUsd: Math.ceil(actual) - microUsd, reads: 1 } });
};

const spentThisMonth = async (now = new Date()) => {
    const month = await AiBudget.findById(`month:${now.toISOString().slice(0, 7)}`).lean();
    return { usd: (month?.microUsd || 0) / 1e6, limitUsd: monthlyLimit() / 1e6, reads: month?.reads || 0 };
};

module.exports = { reserve, spentThisMonth, LimitReached, DAILY_READS };
