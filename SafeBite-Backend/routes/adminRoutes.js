const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();

// ✅ FIX: Using Destructuring because adminFirewall exports { protectAdmin }
const { protectAdmin } = require("../middlewares/adminFirewall");

const { 
    getDashboardStats, 
    getPendingReports, 
    resolveReport
} = require('../controllers/adminController');

const { 
    createAlert, 
    getHistory: getAllAdminAlerts, 
    deleteAlert 
} = require('../controllers/alertController');

// ✅ NEW: JWT Login Route (Publicly Accessible)
router.post('/login', (req, res) => {
    const { secret, deviceId } = req.body;
    if (secret === (process.env.ADMIN_SECRET || 'SAFEBITE_SUPER_ADMIN_2025')) {
        // Generate short-lived JWT token
        const token = jwt.sign(
            { role: 'admin', deviceId }, 
            process.env.JWT_SECRET || 'safebite_secure_jwt_key', 
            { expiresIn: '8h' }
        );
        res.json({ success: true, token });
    } else {
        res.status(401).json({ message: "Invalid Admin Credentials" });
    }
});

// 🔒 Apply Firewall to ALL OTHER Admin Routes
router.use(protectAdmin);

// ✅ Verified Check (Returns if JWT is valid)
router.post('/verify', (req, res) => {
    res.json({ 
        success: true, 
        message: "✅ Token Verified Successfully",
        adminId: req.admin?.deviceId || "Session Active"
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