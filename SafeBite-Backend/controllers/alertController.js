const Alert = require('../models/Alert');
const User = require('../models/userModel');
const Device = require('../models/Device');
const { getMessaging } = require('../config/firebaseAdmin');

// @desc    Create Alert & Send Push Notification
// @route   POST /api/admin/alert
const createAlert = async (req, res) => {
    // 🔒 Security checks handled by middleware
    
    try {
        const { title, message, level, expiryHours, isNational, city } = req.body;

        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + Number(expiryHours));

        // 1. Save to Database
        const alert = await Alert.create({
            title,
            message,
            level,
            city,
            isNational,
            expiresAt
        });

        const messaging = getMessaging();
        if (!messaging) {
            return res.status(201).json({ success: true, data: alert, message: "Alert saved. Push is off, so no notification was sent." });
        }

        // 2. SEND PUSH NOTIFICATION 🔔 (Scalable Batching)
        // ✅ BUG FIX: Optimized query (lean) and batch sending (500 tokens limit)
        // User still holds the tokens of old profiles that have not come back yet
        const [devices, users] = await Promise.all([Device, User].map(M => M.find({ fcmToken: { $ne: null } }).select('fcmToken').lean()));
        const allTokens = [...new Set([...devices, ...users].map(d => d.fcmToken).filter(Boolean))];

        if (allTokens.length > 0) {
            // FCM multicast limit is 500 tokens per request
            const BATCH_SIZE = 500;
            let totalSuccess = 0;
            let totalFailure = 0;

            for (let i = 0; i < allTokens.length; i += BATCH_SIZE) {
                const batch = allTokens.slice(i, i + BATCH_SIZE);
                const pushMessage = {
                    notification: {
                        title: `🚨 ${title}`,
                        body: message,
                    },
                    tokens: batch,
                };

                try {
                    const response = await messaging.sendEachForMulticast(pushMessage);
                    totalSuccess += response.successCount;
                    totalFailure += response.failureCount;
                } catch (sendError) {
                    console.error(`❌ Batch ${i / BATCH_SIZE} failed:`, sendError.message);
                }
            }
            
            console.log(`🔥 Alert Sent! Total Success: ${totalSuccess}, Fail: ${totalFailure}`);
        }

        res.status(201).json({ success: true, data: alert, message: "Alert Published & Notifications Sent!" });

    } catch (error) {
        console.error("Alert Error:", error);
        res.status(500).json({ message: "Failed to create alert" });
    }
};

const getHistory = async (req, res) => {
    try {
        const alerts = await Alert.find().sort({ createdAt: -1 });
        res.json({ success: true, data: alerts });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

const getActiveAlerts = async (req, res) => {
    try {
        const alerts = await Alert.find({ expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
        res.json({ success: true, data: alerts });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

const deleteAlert = async (req, res) => {
    try {
        await Alert.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Alert Deleted" });
    } catch (error) { res.status(500).json({ message: "Server Error" }); }
};

module.exports = { createAlert, getHistory, getActiveAlerts, deleteAlert };