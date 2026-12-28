const crypto = require('crypto');
const express = require('express');
const { sendReminders } = require('../services/expiryReminders');

const MIN_LENGTH = 32;
const digest = (value) => crypto.createHash('sha256').update(value).digest();

// Called once a day by a scheduler, because the free server sleeps and cannot keep its own clock
module.exports = () => {
    const router = express.Router();
    router.post('/expiry-reminders', async (req, res) => {
        const secret = process.env.JOB_SECRET || '';
        const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
        if (secret.length < MIN_LENGTH || !crypto.timingSafeEqual(digest(given), digest(secret))) return res.status(401).json({ message: 'Not allowed' });
        try {
            res.json({ success: true, ...await sendReminders() });
        } catch (err) {
            console.error('Expiry reminders failed:', err.message);
            res.status(500).json({ message: 'Server Error' });
        }
    });
    return router;
};
