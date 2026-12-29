const express = require('express');
const { getActiveAlerts } = require('../controllers/alertController');

const router = express.Router();
router.get('/', getActiveAlerts);

module.exports = router;
