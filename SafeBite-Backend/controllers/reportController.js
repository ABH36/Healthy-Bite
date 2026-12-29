const Report = require('../models/Report');
const { isBarcode } = require('../utils/barcode');
const { fail } = require('../utils/fail');

const submitReport = async (req, res) => {
    const { barcode, productName = '', issueType, description = '' } = req.body || {};
    const isText = (value, max) => typeof value === 'string' && value.length <= max;
    if (!isBarcode(barcode) || !Report.ISSUES.includes(issueType) || !isText(productName, 1000) || !isText(description, 300)) {
        return res.status(400).json({ message: 'Please check the report.' });
    }

    try {
        const report = { user: req.user._id, barcode, issueType };
        if (await Report.exists({ ...report, status: 'Pending' })) {
            return res.status(400).json({ code: 'ALREADY_REPORTED', message: 'You have already reported this. We are looking at it.' });
        }
        await Report.create({ ...report, productName: productName.trim().slice(0, 200) || 'Unknown product', description: description.trim() });
        res.status(201).json({ success: true });
    } catch (err) { fail(res, 'Saving a report', err); }
};

module.exports = { submitReport };
