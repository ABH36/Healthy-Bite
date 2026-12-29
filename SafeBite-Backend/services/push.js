const Device = require('../models/Device');
const User = require('../models/User');

const MAX_PER_MESSAGE = 500; // limit of Firebase

// One message to every phone that allowed notifications
const sendToAll = async (messaging, notification) => {
    // User still holds the tokens of old profiles that have not come back yet
    const owners = await Promise.all([Device, User].map(M => M.find({ fcmToken: { $ne: null } }).select('fcmToken').lean()));
    const tokens = [...new Set(owners.flat().map(owner => owner.fcmToken))];

    let sent = 0;
    for (let i = 0; i < tokens.length; i += MAX_PER_MESSAGE) {
        try {
            const { successCount } = await messaging.sendEachForMulticast({ notification, tokens: tokens.slice(i, i + MAX_PER_MESSAGE) });
            sent += successCount;
        } catch (err) { console.error('Sending an alert failed:', err.message); }
    }
    return { sent, phones: tokens.length };
};

module.exports = { sendToAll };
