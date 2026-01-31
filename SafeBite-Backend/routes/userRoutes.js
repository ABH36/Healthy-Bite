const express = require('express');
const router = express.Router();
const { 
    getUserProfile, 
    updateProfile, 
    syncFcmToken,  
    logProduct     
} = require('../controllers/userController');


router.get('/:deviceId', getUserProfile);
router.put('/update', updateProfile); 
router.post('/fcm', syncFcmToken);
router.post('/log', logProduct);      

module.exports = router;