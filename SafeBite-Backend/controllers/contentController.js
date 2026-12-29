const HealthCard = require('../models/HealthCard');
const { guide } = require('../engine/guide');
const { DAY_MS } = require('../utils/days');
const { fail } = require('../utils/fail');

// Shown while no card was written
const DEFAULT_CARD = {
    en: { title: 'Hidden sugar', tip: 'Look at the first three ingredients. If sugar is there, it is a main ingredient.' },
    hi: { title: 'छुपी हुई चीनी', tip: 'पहली तीन सामग्रियां देखें। उनमें चीनी है तो वह मुख्य सामग्री है।' }
};

// A different card each day, in the language of the user when there is one
const getDailyCard = async (req, res) => {
    const language = req.query.lang === 'hi' ? 'hi' : 'en';
    try {
        for (const choice of new Set([language, 'en'])) {
            const cards = await HealthCard.find({ isActive: true, language: choice }).sort({ _id: 1 }).select('title tip').lean();
            if (cards.length > 0) return res.json({ success: true, data: cards[Math.floor(Date.now() / DAY_MS) % cards.length] });
        }
        res.json({ success: true, data: DEFAULT_CARD[language] });
    } catch (err) { fail(res, 'Loading the daily card', err); }
};

const createCard = async (req, res) => {
    const { title, tip, language } = req.body || {};
    const isText = (value, max) => typeof value === 'string' && value.trim() && value.length <= max;
    if (!isText(title, 100) || !isText(tip, 500) || !['en', 'hi'].includes(language)) return res.status(400).json({ message: 'Please check the card.' });
    try {
        res.status(201).json({ success: true, data: await HealthCard.create({ title: title.trim(), tip: tip.trim(), language }) });
    } catch (err) { fail(res, 'Creating a card', err); }
};

// Also saved on the phone, for use without a connection
const getAllIngredients = (req, res) => res.json({ success: true, data: guide });

module.exports = { getDailyCard, createCard, getAllIngredients };
