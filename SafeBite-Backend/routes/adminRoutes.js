const express = require('express');
const router = express.Router();

// ✅ FIX: Using Destructuring because adminFirewall exports { protectAdmin }
const { protectAdmin } = require("../middlewares/adminFirewall");

const { 
    getDashboardStats, 
    getPendingReports, 
    resolveReport,
    createAlert,
    getAllAdminAlerts,
    deleteAlert
} = require('../controllers/adminController');

// 🔒 Apply Firewall to ALL Admin Routes
router.use(protectAdmin);

// ✅ NEW: Verify Route (Frontend Admin Login ke liye jaruri hai)
router.post('/verify', (req, res) => {
    res.json({ 
        success: true, 
        message: "✅ Admin Verified Successfully",
        adminId: global.ADMIN_DEVICE_ID || "Session Active"
    });
});

// 📊 Stats & Reports
router.get('/stats', getDashboardStats);
router.get('/reports', getPendingReports);
router.put('/report/:id', resolveReport);

// 📢 Notification Management
router.post('/alert', createAlert);
router.get('/alerts-history', getAllAdminAlerts);
router.delete('/alert/:id', deleteAlert);

module.exports = router;