const StockItem = require('../models/StockItem');
const { isDay } = require('../utils/days');

const BARCODE = /^[0-9]{8,14}$/;
const MAX_ITEMS = 300;

const toPublic = ({ _id, name, barcode, image, expiresOn }) => ({ id: String(_id), name, barcode, image, expiresOn });

const fail = (res, err) => {
    if (err.name === 'CastError') return res.status(404).json({ message: 'Not found' });
    console.error('Stock failed:', err.message);
    return res.status(500).json({ message: 'Server Error' });
};

// First what expires first; things without a date at the end
const list = async (req, res) => {
    try {
        const items = await StockItem.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
        items.sort((a, b) => (a.expiresOn || '9999').localeCompare(b.expiresOn || '9999'));
        res.json({ success: true, data: items.map(toPublic) });
    } catch (err) { fail(res, err); }
};

const add = async (req, res) => {
    const { name, barcode, image, expiresOn } = req.body || {};
    const valid = typeof name === 'string' && name.trim() && name.length <= 200
        && (!barcode || (typeof barcode === 'string' && BARCODE.test(barcode)))
        && (!image || (typeof image === 'string' && image.length <= 500 && image.startsWith('https://')))
        && (!expiresOn || isDay(expiresOn));
    if (!valid) return res.status(400).json({ message: 'Please check the details.' });

    try {
        if (await StockItem.countDocuments({ user: req.user._id }) >= MAX_ITEMS) return res.status(400).json({ code: 'STOCK_FULL', message: 'The list is full.' });
        const item = await StockItem.create({ user: req.user._id, name: name.trim(), barcode: barcode || undefined, image: image || undefined, expiresOn: expiresOn || undefined });
        res.status(201).json({ success: true, data: toPublic(item) });
    } catch (err) { fail(res, err); }
};

const setExpiry = async (req, res) => {
    const { expiresOn } = req.body || {};
    if (expiresOn && !isDay(expiresOn)) return res.status(400).json({ message: 'Please check the date.' });
    try {
        const change = expiresOn ? { $set: { expiresOn, reminded: false } } : { $unset: { expiresOn: 1 }, $set: { reminded: false } };
        const item = await StockItem.findOneAndUpdate({ _id: String(req.params.id), user: req.user._id }, change, { returnDocument: 'after' }).lean();
        if (!item) return res.status(404).json({ message: 'Not found' });
        res.json({ success: true, data: toPublic(item) });
    } catch (err) { fail(res, err); }
};

const remove = async (req, res) => {
    try {
        const { deletedCount } = await StockItem.deleteOne({ _id: String(req.params.id), user: req.user._id });
        if (!deletedCount) return res.status(404).json({ message: 'Not found' });
        res.json({ success: true });
    } catch (err) { fail(res, err); }
};

module.exports = { list, add, setExpiry, remove };
