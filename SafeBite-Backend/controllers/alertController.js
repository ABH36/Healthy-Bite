const Alert = require('../models/Alert');
const firebase = require('../config/firebaseAdmin');
const { sendToAll } = require('../services/push');
const { fail } = require('../utils/fail');

const HOUR_MS = 60 * 60 * 1000;
const MAX_HOURS = 30 * 24;

const createAlert = async (req, res) => {
    const { title, message, level, expiryHours } = req.body || {};
    const isText = (value, max) => typeof value === 'string' && value.trim() && value.length <= max;
    const valid = isText(title, 100) && isText(message, 500) && Alert.LEVELS.includes(level) && expiryHours > 0 && expiryHours <= MAX_HOURS;
    if (!valid) return res.status(400).json({ message: 'Please check the alert.' });

    try {
        const alert = await Alert.create({ title: title.trim(), message: message.trim(), level, expiresAt: new Date(Date.now() + expiryHours * HOUR_MS) });
        const messaging = firebase.getMessaging();
        const push = messaging ? await sendToAll(messaging, { title: alert.title, body: alert.message }) : null;
        res.status(201).json({ success: true, data: alert, push });
    } catch (err) { fail(res, 'Creating an alert', err); }
};

const listAlerts = (filter) => async (req, res) => {
    try {
        res.json({ success: true, data: await Alert.find(filter()).sort({ createdAt: -1 }).lean() });
    } catch (err) { fail(res, 'Loading alerts', err); }
};
const getHistory = listAlerts(() => ({}));
const getActiveAlerts = listAlerts(() => ({ expiresAt: { $gt: new Date() } }));

const deleteAlert = async (req, res) => {
    try {
        await Alert.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    } catch (err) { fail(res, 'Deleting an alert', err); }
};

module.exports = { createAlert, getHistory, getActiveAlerts, deleteAlert };
