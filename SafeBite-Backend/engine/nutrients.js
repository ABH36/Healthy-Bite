const { UK_FOP } = require('./sources');

// India's own front-of-pack limits are not final yet (Supreme Court order of 26 Nov 2026).
// Until FSSAI notifies them we use the published UK limits. Replace these tables when they arrive.
// Grams per 100 g (food) or 100 ml (drink): above "high" is high, up to "low" is low.
const LIMITS = {
    food: { sugars: { low: 5, high: 22.5 }, saturates: { low: 1.5, high: 5 }, salt: { low: 0.3, high: 1.5 } },
    drink: { sugars: { low: 2.5, high: 11.25 }, saturates: { low: 0.75, high: 2.5 }, salt: { low: 0.3, high: 0.75 } }
};
// People drink a glass, not 100 ml. The same guidance calls a drink high above these amounts per portion.
const GLASS_ML = 250;
const HIGH_PER_GLASS = { sugars: 13.5, saturates: 3, salt: 0.9 };

const LABELS = {
    sugars: { en: 'sugar', hi: 'चीनी' },
    saturates: { en: 'saturated fat', hi: 'सैचुरेटेड फैट' },
    salt: { en: 'salt', hi: 'नमक' }
};

const round = (n) => Math.round(n * 10) / 10;

const readNutrients = (nutrition = {}, isDrink = false) => Object.entries(LIMITS[isDrink ? 'drink' : 'food']).map(([key, limit]) => {
    const amount = nutrition?.[key];
    if (typeof amount !== 'number') return { key, amount: null, level: 'unknown' };
    const perGlass = isDrink ? amount * GLASS_ML / 100 : null;
    const high = amount > limit.high || (isDrink && perGlass > HIGH_PER_GLASS[key]);
    const level = high ? 'high' : amount > limit.low ? 'medium' : 'low';
    return { key, amount: round(amount), ...(isDrink && { perGlass: round(perGlass) }), level };
});

module.exports = { readNutrients, LABELS, GLASS_ML, SOURCE: UK_FOP };
