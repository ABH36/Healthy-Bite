const express = require('express');
const jwt = require('jsonwebtoken');
const { protectAdmin } = require('../middlewares/adminFirewall');
const auditLogger = require('../middlewares/auditLogger');
const { createLoginLimiter } = require('../middlewares/ipLimiter');
const { verifyPassword } = require('../utils/password');
const { getDashboardStats, getPendingReports, resolveReport } = require('../controllers/adminController');
const { getPending, reject } = require('../controllers/labelController');
const { createAlert, getHistory, deleteAlert } = require('../controllers/alertController');

module.exports = () => {
    const router = express.Router();

    router.post('/login', createLoginLimiter(), async (req, res) => {
        const { password, deviceId } = req.body || {};
        if (!(await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH))) {
            return res.status(401).json({ message: 'Wrong password' });
        }
        const token = jwt.sign(
            { role: 'admin', deviceId: String(deviceId || '').slice(0, 64) },
            process.env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: '8h' }
        );
        res.json({ success: true, token });
    });

    // Everything below needs a valid admin token
    router.use(protectAdmin, auditLogger);

    router.get('/stats', getDashboardStats);
    router.get('/reports', getPendingReports);
    router.put('/report/:id', resolveReport);

    router.get('/labels', getPending);
    router.delete('/label/:id', reject);

    router.post('/alert', createAlert);
    router.get('/alerts-history', getHistory);
    router.delete('/alert/:id', deleteAlert);

    return router;
};
