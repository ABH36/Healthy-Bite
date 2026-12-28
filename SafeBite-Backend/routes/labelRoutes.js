const express = require('express');
const { requireDevice } = require('../middlewares/deviceAuth');
const { createPhotoLimiter } = require('../middlewares/ipLimiter');
const { readPhotos, saveLabel } = require('../controllers/labelController');

// Mounted before the general 50 kB body limit. Photos are only accepted from a known phone.
module.exports = () => {
    const router = express.Router();
    router.post('/read', createPhotoLimiter(), requireDevice, express.json({ limit: '7mb' }), readPhotos);
    router.post('/', requireDevice, express.json({ limit: '50kb' }), saveLabel);
    return router;
};
