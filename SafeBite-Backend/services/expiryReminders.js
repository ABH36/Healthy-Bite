const StockItem = require('../models/StockItem');
const Device = require('../models/Device');
const { getMessaging } = require('../config/firebaseAdmin');
const { allowedOrigins } = require('../config/env');
const { localDay, addDays } = require('../utils/days');

const DAYS_BEFORE = 3;
const GONE = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'];

const TEXT = {
    en: (names, more) => ({ title: 'Use it before it expires', body: `${names.join(', ')}${more ? ` and ${more} more` : ''}` }),
    hi: (names, more) => ({ title: 'खराब होने से पहले इस्तेमाल करें', body: `${names.join(', ')}${more ? ` और ${more} चीज़ें` : ''}` })
};

// Run once a day. Everything that is due goes into one message per phone, and each item is mentioned once.
const sendReminders = async (now = new Date(), messaging = getMessaging()) => {
    if (!messaging) return { sent: 0, families: 0, off: true };
    const today = localDay(now, 'Asia/Kolkata');
    const due = await StockItem.find({ expiresOn: { $gte: today, $lte: addDays(today, DAYS_BEFORE) }, reminded: false }).sort({ expiresOn: 1 }).lean();
    const families = Map.groupBy(due, item => String(item.user));

    const site = allowedOrigins()[0];
    const link = site?.startsWith('https://') ? { webpush: { fcmOptions: { link: `${site}/stock` } } } : {};

    let sent = 0;
    for (const items of families.values()) {
        const devices = await Device.find({ user: items[0].user, fcmToken: { $ne: null } }).select('fcmToken language').lean();
        if (devices.length === 0) continue; // the app still shows it on the home page
        // Marked first: after a crash a missing reminder is better than the same one every day
        await StockItem.updateMany({ _id: { $in: items.map(i => i._id) } }, { reminded: true });

        const names = items.slice(0, 3).map(i => i.name.slice(0, 40));
        for (const device of devices) {
            const notification = (TEXT[device.language] || TEXT.en)(names, items.length - names.length);
            try {
                await messaging.send({ token: device.fcmToken, notification, ...link });
                sent++;
            } catch (err) {
                if (GONE.includes(err.code)) await Device.updateOne({ _id: device._id }, { $unset: { fcmToken: 1 } });
                else console.error('Reminder not sent:', err.code || err.message);
            }
        }
    }
    return { sent, families: families.size };
};

module.exports = { sendReminders };
