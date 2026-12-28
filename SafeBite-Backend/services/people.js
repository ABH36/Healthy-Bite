const { AGE_GROUPS } = require('../models/userModel');
const { watchList, ALLERGENS, DIETS, WATCH } = require('../engine/evaluate');

const CONSENT_VERSION = 1; // raise it when the privacy policy changes in a way people must agree to again
const MAX_FAMILY = 9;

const ageGroupOf = (profile) => {
    if (profile?.ageGroup) return profile.ageGroup;
    if (!(profile?.age > 0)) return undefined;
    return profile.age < 12 ? 'child' : profile.age < 18 ? 'teen' : 'adult';
};

const toPublicPerson = (id, name, profile) => ({
    id,
    name,
    ageGroup: ageGroupOf(profile),
    dietType: profile?.dietType || 'No Preference',
    allergens: profile?.allergens || [],
    watch: watchList(profile)
});

// Everyone a scan has to answer for. The account owner is always first.
const peopleOf = (user) => (user ? [
    { id: 'me', name: user.name, profile: user.healthProfile },
    ...user.family.map(p => ({ id: String(p._id), name: p.name, profile: p.healthProfile }))
] : []);

const isListOf = (list, allowed) => Array.isArray(list) && list.every(item => allowed.includes(item));

// Returns { name, healthProfile }, or null. A bad value is refused, not dropped: a lost allergy would be dangerous.
const readPerson = (body) => {
    const { name, ageGroup, watch = [], allergens = [], dietType = 'No Preference' } = body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const valid = cleanName && cleanName.length <= 60
        && AGE_GROUPS.includes(ageGroup)
        && DIETS.includes(dietType)
        && isListOf(watch, WATCH)
        && isListOf(allergens, ALLERGENS);
    return valid ? { name: cleanName, healthProfile: { ageGroup, dietType, watch: [...new Set(watch)], allergens: [...new Set(allergens)] } } : null;
};

const hasConsent = (user) => user.consent?.version === CONSENT_VERSION;

const recordConsent = (user, body) => {
    if (!hasConsent(user) && body?.consent === true) user.consent = { version: CONSENT_VERSION, at: new Date() };
    return hasConsent(user);
};

module.exports = { MAX_FAMILY, toPublicPerson, peopleOf, readPerson, hasConsent, recordConsent };
