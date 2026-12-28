const Audit = require('../models/AdminAudit');
const { clientIp } = require('./ipLimiter');

// Mount after protectAdmin so that only real admin actions are recorded.
module.exports = async (req, res, next) => {
    try {
        await Audit.create({
            action: `${req.method} ${req.originalUrl}`,
            adminDevice: req.admin?.deviceId || 'Unknown',
            ip: clientIp(req),
            route: req.originalUrl
        });
    } catch (e) {
        console.error('Audit log failed:', e.message);
    }
    next();
};
