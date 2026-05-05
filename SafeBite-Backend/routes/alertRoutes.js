const express = require("express");
const router = express.Router();
const { getActiveAlerts } = require('../controllers/alertController');

// @desc    Get Active Alerts for Users
// @route   GET /api/alerts
router.get("/", getActiveAlerts);

module.exports = router;
