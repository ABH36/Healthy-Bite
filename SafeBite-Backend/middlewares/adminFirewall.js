const crypto = require("crypto");

// ✅ FIX: Function ko naam diya 'protectAdmin'
const protectAdmin = (req, res, next) => {
  const deviceId = req.headers['x-device-id'];
  const secret = req.headers['x-admin-secret'];

  // Check 1: Secret Key Match
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ message: "Invalid Admin Secret" });
  }

  // Check 2: First Time Device Setup (Memory-based, resets on restart)
  if (!global.ADMIN_DEVICE_ID) {
    if (deviceId) {
        global.ADMIN_DEVICE_ID = deviceId;
        console.log("🔒 Admin Device Locked to:", deviceId);
    }
  }

  // Check 3: Device Match
  if (global.ADMIN_DEVICE_ID && deviceId !== global.ADMIN_DEVICE_ID) {
    return res.status(403).json({ message: "This device is not authorized as Admin" });
  }

  next();
};

// ✅ FIX: Export object format mein kiya
module.exports = { protectAdmin };