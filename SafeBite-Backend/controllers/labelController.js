const Label = require('../models/Label');
const reader = require('../services/labelReader');
const budget = require('../services/aiBudget');
const { findForUser } = require('../services/labels');
const { findProduct, findAlternatives, present, toEvaluable } = require('../services/productService');
const { peopleOf } = require('../services/people');
const { parseIngredients, isReadable } = require('../engine/parse');

const BARCODE = /^[0-9]{8,14}$/;
const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 2_000_000; // about 1.5 MB per photo
const MAX_LABELS = 200; // per account
// The first bytes, so that only real JPEG photos are passed on
const isJpeg = (data) => typeof data === 'string' && data.length <= MAX_IMAGE_CHARS && data.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(data);

const MESSAGES = {
    DAILY_LIMIT: [429, 'You have used all photo reads for today. You can type the label instead.'],
    MONTHLY_LIMIT: [503, 'Photo reading is paused. You can type the label instead.'],
    NOT_A_LABEL: [422, 'We could not see a food label in this photo.']
};

const readPhotos = async (req, res) => {
    const images = req.body?.images;
    if (!Array.isArray(images) || images.length < 1 || images.length > MAX_IMAGES || !images.every(isJpeg)) {
        return res.status(400).json({ code: 'BAD_PHOTO', message: 'Please send 1 to 3 photos.' });
    }
    if (!reader.isAvailable()) return res.status(503).json({ code: 'AI_OFF', message: 'Photo reading is not available. You can type the label instead.' });

    const reserved = reader.highestCost(images.length);
    let book;
    try {
        book = await budget.reserve(req.user._id, reserved);
        const { facts, microUsd } = await reader.readLabel(images.map(data => ({ type: 'image/jpeg', data })));
        await book(microUsd);
        res.json({ success: true, data: facts });
    } catch (err) {
        if (book) await book(reader.costOfError(err, reserved)).catch(e => console.error('Booking AI cost failed:', e.message));
        const [status, message] = MESSAGES[err.code] || [502, 'We could not read the photo. Please try again or type the label.'];
        if (!MESSAGES[err.code]) console.error('Label reading failed:', err.status || '', err.code || err.name);
        res.status(status).json({ code: MESSAGES[err.code] ? err.code : 'READ_FAILED', message });
    }
};

const amount = (value) => (value === null || value === undefined || value === '' ? null : Number(value));

// For a pack whose ingredients we know, the user only adds the numbers. The rest is ours, word for word.
const withKnownText = async (body) => {
    if (body?.ingredients !== undefined || typeof body?.barcode !== 'string' || !BARCODE.test(body.barcode)) return body;
    const known = await findProduct(body.barcode);
    if (!known) return body;
    const { name, brand, ingredientsText, isDrink } = toEvaluable(known);
    const hasNumber = Object.values(body.nutrition || {}).some(v => amount(v) !== null);
    return hasNumber ? { barcode: body.barcode, nutrition: body.nutrition, name: name.slice(0, 200), brand: (brand || '').slice(0, 100), ingredients: ingredientsText.slice(0, 6000), isDrink } : body;
};

// Saves what the user confirmed or typed, and answers like a scan
const saveLabel = async (req, res) => {
    let body;
    try { body = await withKnownText(req.body); }
    catch { return res.status(503).json({ message: 'The food database is not answering. Please try again.' }); }
    const { barcode, name, brand = '', ingredients, nutrition, isDrink } = body || {};
    const isText = (value, max) => typeof value === 'string' && value.length <= max;
    const amounts = { sugars: amount(nutrition?.sugars), saturates: amount(nutrition?.saturates), salt: amount(nutrition?.salt) };
    const valid = typeof barcode === 'string' && BARCODE.test(barcode)
        && isText(name, 200) && name.trim() && isText(brand, 100) && isText(ingredients, 6000)
        && Object.values(amounts).every(v => v === null || (v >= 0 && v <= 100));
    if (!valid) return res.status(400).json({ code: 'BAD_LABEL', message: 'Please check the details.' });
    if (!isReadable(parseIngredients(ingredients).main)) return res.status(400).json({ code: 'NOT_READABLE', message: 'Please write the ingredients in English.' });

    try {
        const mine = { user: req.user._id, barcode };
        if (await Label.countDocuments({ user: req.user._id }) >= MAX_LABELS && !await Label.exists(mine)) {
            return res.status(400).json({ code: 'TOO_MANY', message: 'You have added the maximum number of products.' });
        }
        await Label.updateOne(mine, {
            name: name.trim(), brand: brand.trim(), ingredientsText: ingredients.trim(), nutrition: amounts, isDrink: isDrink === true, status: 'pending'
        }, { upsert: true, runValidators: true });

        const people = peopleOf(req.user);
        const product = await findForUser(barcode, req.user);
        const data = present(product, people);
        res.json({ success: true, data, alternatives: data.status === 'OK' ? [] : await findAlternatives(product, people) });
    } catch (err) {
        console.error('Saving a label failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

// Admin: who sent it is not shown
const getPending = async (req, res) => {
    try {
        const [data, ai] = await Promise.all([Label.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(100).select('-user').lean(), budget.spentThisMonth()]);
        res.json({ success: true, data, ai: { ...ai, available: reader.isAvailable() } });
    } catch { res.status(500).json({ message: 'Server Error' }); }
};

const reject = async (req, res) => {
    try {
        const { matchedCount } = await Label.updateOne({ _id: String(req.params.id) }, { status: 'rejected' });
        if (!matchedCount) return res.status(404).json({ message: 'Not found' });
        res.json({ success: true });
    } catch { res.status(400).json({ message: 'Invalid request' }); }
};

module.exports = { readPhotos, saveLabel, getPending, reject };
