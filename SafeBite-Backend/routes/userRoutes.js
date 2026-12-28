const express = require('express');
const router = express.Router();
const { requireDevice } = require('../middlewares/deviceAuth');
const { getUserProfile, updateProfile, syncFcmToken, logProduct } = require('../controllers/userController');

router.use(requireDevice);

router.get('/me', getUserProfile);
router.put('/update', updateProfile);
router.post('/fcm', syncFcmToken);
router.post('/log', logProduct);

module.exports = router;
