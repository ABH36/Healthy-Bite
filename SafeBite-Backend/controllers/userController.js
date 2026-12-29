const { findForUser } = require('../services/labels');
const { toEvaluable } = require('../services/productService');
const { evaluate } = require('../engine/evaluate');
const { MAX_FAMILY, toPublicPerson, readPerson, hasConsent, recordConsent } = require('../services/people');
const { addToLog } = require('../services/foodLog');
const { isBarcode } = require('../utils/barcode');
const { localDay } = require('../utils/days');
const { fail } = require('../utils/fail');

// Only these fields ever leave the server
const toPublicProfile = (user) => ({
    name: user.name,
    me: toPublicPerson('me', user.name, user.healthProfile),
    family: user.family.map(p => toPublicPerson(String(p._id), p.name, p.healthProfile)),
    signedIn: Boolean(user.firebaseUid),
    consentNeeded: !hasConsent(user),
    maxFamily: MAX_FAMILY,
    currentStreak: user.currentStreak,
    bestStreak: user.bestStreak,
    dailyLog: user.dailyLog
});

const getUserProfile = (req, res) => {
    res.json({ success: true, data: toPublicProfile(req.user) });
};

// Shared by every change to a person. `change` returns false when that person does not exist.
const savePerson = (isOwner, change) => async (req, res) => {
    const { user, body } = req;
    const person = readPerson(isOwner ? { ...body, ageGroup: 'adult' } : body);
    if (!person) return res.status(400).json({ message: 'Please check the profile details.' });
    if (!recordConsent(user, body)) return res.status(400).json({ code: 'CONSENT_REQUIRED', message: 'Please accept the privacy policy.' });
    if (person.healthProfile.ageGroup !== 'adult') {
        if (body.guardian !== true) return res.status(400).json({ code: 'GUARDIAN_REQUIRED', message: 'Only a parent or guardian can add a person under 18.' });
        person.guardianConfirmedAt = new Date();
    }

    try {
        if (change(user, person, req.params.id) === false) return res.status(404).json({ message: 'Person not found' });
        await user.save();
        res.json({ success: true, data: toPublicProfile(user) });
    } catch (err) { fail(res, 'Profile update', err); }
};

const updateProfile = savePerson(true, (user, person) => { Object.assign(user, person); });

const addToFamily = savePerson(false, (user, person) => { user.family.push(person); });
const addPerson = (req, res) => {
    if (req.user.family.length >= MAX_FAMILY) return res.status(400).json({ code: 'FAMILY_FULL', message: 'The family list is full.' });
    return addToFamily(req, res);
};

const updatePerson = savePerson(false, (user, person, id) => {
    const existing = user.family.id(id);
    if (!existing) return false;
    Object.assign(existing, { guardianConfirmedAt: undefined, ...person });
});

const removePerson = async (req, res) => {
    const existing = req.user.family.id(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Person not found' });
    try {
        existing.deleteOne();
        await req.user.save();
        res.json({ success: true, data: toPublicProfile(req.user) });
    } catch (err) { fail(res, 'Removing a person', err); }
};

const syncFcmToken = async (req, res) => {
    const { token, language } = req.body || {};
    if (typeof token !== 'string' || !token || token.length > 4096) {
        return res.status(400).json({ message: "Invalid token" });
    }
    try {
        req.device.fcmToken = token;
        req.device.language = language === 'hi' ? 'hi' : 'en';
        await req.device.save();
        res.json({ success: true });
    } catch (err) { fail(res, 'Token sync', err); }
};

const readTimeZone = (req) => {
    const zone = req.headers['x-timezone'] || 'Asia/Kolkata';
    try { localDay(new Date(), zone); return zone; } catch { return 'Asia/Kolkata'; }
};

// "I ate this"
const logProduct = async (req, res) => {
    const { user, body } = req;
    if (!isBarcode(body?.barcode)) return res.status(400).json({ message: 'Barcode required' });
    try {
        const product = await findForUser(body.barcode, user);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        const verdict = evaluate(toEvaluable(product), user.healthProfile).status;
        const day = addToLog(user, { barcode: body.barcode, name: product.name, verdict }, readTimeZone(req));
        await user.save();
        res.json({ success: true, currentStreak: user.currentStreak, itemsToday: day.products.length });
    } catch (err) { fail(res, 'Logging food', err); }
};

// Notifications off for this phone
const removeFcmToken = async (req, res) => {
    try {
        req.device.fcmToken = undefined;
        await req.device.save();
        res.json({ success: true });
    } catch (err) { fail(res, 'Token removal', err); }
};

module.exports = { removeFcmToken, getUserProfile, updateProfile, addPerson, updatePerson, removePerson, syncFcmToken, logProduct };
