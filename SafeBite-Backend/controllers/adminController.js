const Alert = require('../models/Alert');
const Product = require('../models/Product');
const Report = require('../models/Report');
const { fail } = require('../utils/fail');

const getDashboardStats = async (req, res) => {
    try {
        const [totalProducts, highProducts, unknownProducts, activeAlerts] = await Promise.all([
            Product.countDocuments(),
            Product.countDocuments({ 'analysis.status': { $in: ['LIMIT', 'AVOID'] } }),
            Product.countDocuments({ 'analysis.status': 'UNKNOWN' }),
            Alert.countDocuments({ expiresAt: { $gt: new Date() } })
        ]);
        res.json({ success: true, stats: { totalProducts, highProducts, unknownProducts, activeAlerts } });
    } catch (err) { fail(res, 'Admin stats', err); }
};

const getPendingReports = async (req, res) => {
    try {
        const reports = await Report.find({ status: 'Pending' }).sort({ createdAt: -1 }).lean();
        res.json({ success: true, count: reports.length, data: reports });
    } catch (err) { fail(res, 'Loading reports', err); }
};

const resolveReport = async (req, res) => {
    const { status } = req.body || {};
    if (!['Resolved', 'Rejected'].includes(status)) return res.status(400).json({ message: 'The status must be Resolved or Rejected.' });
    try {
        const report = await Report.findByIdAndUpdate(req.params.id, { status }, { returnDocument: 'after' });
        if (!report) return res.status(404).json({ message: 'Report not found' });
        res.json({ success: true, data: report });
    } catch (err) { fail(res, 'Closing a report', err); }
};

module.exports = { getDashboardStats, getPendingReports, resolveReport };
