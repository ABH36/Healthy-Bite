const express = require('express');
const { requireDevice } = require('../middlewares/deviceAuth');
const { createAccountLimiter } = require('../middlewares/ipLimiter');
const { getUserProfile, updateProfile, addPerson, updatePerson, removePerson, syncFcmToken, removeFcmToken, logProduct } = require('../controllers/userController');
const { signIn, signOut, download, remove } = require('../controllers/accountController');

module.exports = () => {
    const router = express.Router();
    const accountLimiter = createAccountLimiter();
    router.use(requireDevice);

    router.get('/me', getUserProfile);
    router.put('/update', updateProfile);
    router.post('/family', addPerson);
    router.put('/family/:id', updatePerson);
    router.delete('/family/:id', removePerson);
    router.post('/fcm', syncFcmToken);
    router.delete('/fcm', removeFcmToken);
    router.post('/log', logProduct);

    router.post('/sign-in', accountLimiter, signIn);
    router.post('/sign-out', signOut);
    router.get('/export', accountLimiter, download);
    router.delete('/', accountLimiter, remove);

    return router;
};
