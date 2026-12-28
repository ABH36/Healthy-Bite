const crypto = require('crypto');
const User = require('../models/userModel');
const Review = require('../models/Review');

const ID_FORMAT = /^[\w-]{8,64}$/;
const KEY_FORMAT = /^[0-9a-f]{64}$/;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const findUser = (deviceId) => User.findOne({ deviceId }).select('+deviceKeyHash');

// The device ID only says which profile is meant. The secret device key proves ownership.
// The key is bound to the profile the first time it is seen.
const loadOwner = async (deviceId, key) => {
    const deviceKeyHash = sha256(key);
    let user = await findUser(deviceId);

    if (!user) {
        try {
            await User.create({ deviceId, deviceKeyHash });
        } catch (err) {
            if (err.code !== 11000) throw err; // another request created it at the same moment
        }
        user = await findUser(deviceId);
    } else if (!user.deviceKeyHash) {
        // Profile from before device keys existed. IDs of reviewers were public in the old API,
        // so knowing one of those proves nothing and it cannot be claimed.
        if (await Review.exists({ deviceId })) return null;
        await User.updateOne({ deviceId, deviceKeyHash: null }, { deviceKeyHash });
        user = await findUser(deviceId);
    }

    const matches = user?.deviceKeyHash
        && crypto.timingSafeEqual(Buffer.from(user.deviceKeyHash), Buffer.from(deviceKeyHash));
    return matches ? user : null;
};

const authenticate = (required) => async (req, res, next) => {
    const deviceId = req.headers['x-device-id'];
    const key = req.headers['x-device-key'];

    if (!deviceId && !key && !required) return next();
    if (!ID_FORMAT.test(deviceId || '') || !KEY_FORMAT.test(key || '')) {
        return res.status(401).json({ code: 'DEVICE_AUTH_REQUIRED', message: 'Please update the app.' });
    }

    try {
        const user = await loadOwner(deviceId, key);
        if (!user) return res.status(401).json({ code: 'DEVICE_REJECTED', message: 'This device needs a new profile.' });
        req.user = user;
        next();
    } catch (err) {
        console.error('Device check failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { requireDevice: authenticate(true), optionalDevice: authenticate(false) };
