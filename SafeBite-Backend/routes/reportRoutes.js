const express = require('express');
const router = express.Router();
const { requireDevice } = require('../middlewares/deviceAuth');
const { submitReport } = require('../controllers/reportController');

router.post('/', requireDevice, submitReport);

module.exports = router;