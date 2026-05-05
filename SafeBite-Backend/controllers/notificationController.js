const Alert = require('../models/Alert');

// @desc    Get Active Public Alerts
// @route   GET /api/alerts
const getActiveAlerts = async (req, res) => {
    try {
        // Fetch only alerts that haven't expired
        const now = new Date();
        const alerts = await Alert.find({ 
            expiresAt: { $gt: now } 
        }).sort({ createdAt: -1 });

        res.json({ success: true, count: alerts.length, data: alerts });
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { getActiveAlerts };