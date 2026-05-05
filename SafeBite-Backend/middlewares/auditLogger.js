const Audit = require("../models/AdminAudit");

module.exports = async (req, res, next) => {
  // Only log if it's an admin-related route or has an admin token/secret
  const isToken = req.headers.authorization?.startsWith('Bearer ');
  const isSecret = req.headers["x-admin-secret"]; // Support for login handshake

  if (!isToken && !isSecret) return next();

  try {
    await Audit.create({
      action: `${req.method} ${req.originalUrl}`,
      adminDevice: req.headers["x-device-id"] || "Unknown",
      ip: req.ip,
      route: req.originalUrl
    });
  } catch (e) {
    console.error("Audit Log Fail:", e.message);
  }

  next();
};
