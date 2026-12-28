const crypto = require('crypto');
const mongoose = require('mongoose');
const Device = require('../models/Device');
const User = require('../models/userModel');
const Review = require('../models/Review');

const ID_FORMAT = /^[\w-]{8,64}$/;
const KEY_FORMAT = /^[0-9a-f]{64}$/;
const DUPLICATE = 11000;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

// First visit of a phone. Returns null when its ID belongs to a profile it may not open.
const register = async (deviceId, keyHash) => {
    const existing = await User.findOne({ deviceId }).select('claimed fcmToken').lean();
    if (existing) {
        if (existing.claimed) return null;
        // Profile from before device keys existed. IDs of reviewers were public in the old API,
        // so knowing one of those proves nothing and it cannot be claimed.
        if (await Review.exists({ deviceId })) return null;
    }
    try {
        return await Device.create({ deviceId, keyHash, user: existing?._id || new mongoose.Types.ObjectId(), fcmToken: existing?.fcmToken });
    } catch (err) {
        if (err.code !== DUPLICATE) throw err; // a parallel request registered this phone
        return Device.findOne({ deviceId });
    }
};

// The device ID only says which phone is meant. The secret device key proves it.
const loadDevice = async (deviceId, key) => {
    const keyHash = sha256(key);
    const device = await Device.findOne({ deviceId }) || await register(deviceId, keyHash);
    if (!device || !crypto.timingSafeEqual(Buffer.from(device.keyHash), Buffer.from(keyHash))) return null;

    let user = await User.findById(device.user);
    if (!user) {
        // Parallel first requests all end up with the same profile
        await User.updateOne({ _id: device.user }, { $setOnInsert: { deviceId, claimed: true } }, { upsert: true })
            .catch(err => { if (err.code !== DUPLICATE) throw err; });
        user = await User.findById(device.user);
    } else if (!user.claimed) {
        await User.updateOne({ _id: user._id }, { $set: { claimed: true }, $unset: { fcmToken: 1 } });
        user = await User.findById(user._id);
    }
    return user && { device, user };
};

const authenticate = (required) => async (req, res, next) => {
    const deviceId = req.headers['x-device-id'];
    const key = req.headers['x-device-key'];

    if (!deviceId && !key && !required) return next();
    if (!ID_FORMAT.test(deviceId || '') || !KEY_FORMAT.test(key || '')) {
        return res.status(401).json({ code: 'DEVICE_AUTH_REQUIRED', message: 'Please update the app.' });
    }

    try {
        const found = await loadDevice(deviceId, key);
        if (!found) return res.status(401).json({ code: 'DEVICE_REJECTED', message: 'This device needs a new profile.' });
        req.device = found.device;
        req.user = found.user;
        next();
    } catch (err) {
        console.error('Device check failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { requireDevice: authenticate(true), optionalDevice: authenticate(false) };
