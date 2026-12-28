const Alert = require('../models/Alert');
const Product = require('../models/productModel');
const Report = require('../models/Report');

// ---------------------------------------------------------
// 📊 DASHBOARD & REPORTS
// ---------------------------------------------------------

// @desc    Get Dashboard Stats
// @route   GET /api/admin/stats
const getDashboardStats = async (req, res) => {
    try {
        const totalScanned = await Product.countDocuments();
        const dangerousCount = await Product.countDocuments({ 'analysis.status': 'RED' });
        
        // Brand Safety Scoring (Fixed Logic)
        const unsafeBrands = await Product.aggregate([
            { $match: { 'analysis.status': 'RED' } },
            { $group: { _id: "$brand", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 5 }
        ]);

        // Count Active Alerts (Using Alert Model)
        const activeAlerts = await Alert.countDocuments();

        res.json({
            success: true,
            stats: {
                totalProducts: totalScanned,
                dangerousProducts: dangerousCount,
                unsafeBrands: unsafeBrands,
                activeAlerts: activeAlerts
            }
        });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

// @desc    Get Pending Reports
// @route   GET /api/admin/reports
const getPendingReports = async (req, res) => {
    try {
        const reports = await Report.find({ status: 'Pending' }).sort({ createdAt: -1 });
        res.json({ success: true, count: reports.length, data: reports });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

// @desc    Resolve Report
// @route   PUT /api/admin/report/:id
const resolveReport = async (req, res) => {
    try {
        const { status, adminNote } = req.body;

        if (!['Resolved', 'Rejected'].includes(status)) {
            return res.status(400).json({ message: "Invalid status value. Must be Resolved or Rejected." });
        }

        const report = await Report.findById(req.params.id);
        if (!report) return res.status(404).json({ message: "Report not found" });

        report.status = status; 
        report.adminNote = (adminNote || 'No admin note').trim().substring(0, 500);
        await report.save();

        res.json({ success: true, message: `Report ${status}`, data: report });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

module.exports = { 
    getDashboardStats, 
    getPendingReports, 
    resolveReport
};