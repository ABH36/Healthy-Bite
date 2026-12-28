const { findForUser } = require('../services/labels');
const { toEvaluable } = require('../services/productService');
const { evaluate } = require('../engine/evaluate');
const { MAX_FAMILY, toPublicPerson, readPerson, hasConsent, recordConsent } = require('../services/people');

const { localDay } = require('../utils/days');

const KEEP_LOG_DAYS = 90; // the privacy policy promises this

// Only these fields ever leave the server
const toPublicProfile = (user) => ({
    name: user.name,
    me: toPublicPerson('me', user.name, user.healthProfile),
    family: user.family.map(p => toPublicPerson(String(p._id), p.name, p.healthProfile)),
    signedIn: Boolean(user.firebaseUid),
    consentNeeded: !hasConsent(user),
    currentStreak: user.currentStreak,
    bestStreak: user.bestStreak,
    dailyLog: user.dailyLog
});

const getUserProfile = (req, res) => {
    res.json({ success: true, data: toPublicProfile(req.user) });
};

// Shared by every change to a person. `change` returns false when that person does not exist.
const savePerson = (isOwner, change) => async (req, res) => {
    const { user, body } = req;
    const person = readPerson(isOwner ? { ...body, ageGroup: 'adult' } : body);
    if (!person) return res.status(400).json({ message: 'Please check the profile details.' });
    if (!recordConsent(user, body)) return res.status(400).json({ code: 'CONSENT_REQUIRED', message: 'Please accept the privacy policy.' });
    if (person.healthProfile.ageGroup !== 'adult') {
        if (body.guardian !== true) return res.status(400).json({ code: 'GUARDIAN_REQUIRED', message: 'Only a parent or guardian can add a person under 18.' });
        person.guardianConfirmedAt = new Date();
    }

    try {
        if (change(user, person, req.params.id) === false) return res.status(404).json({ message: 'Person not found' });
        await user.save();
        res.json({ success: true, data: toPublicProfile(user) });
    } catch (err) {
        console.error('Profile update failed:', err.message);
        res.status(500).json({ message: 'Update Failed' });
    }
};

const updateProfile = savePerson(true, (user, person) => { Object.assign(user, person); });

const addToFamily = savePerson(false, (user, person) => { user.family.push(person); });
const addPerson = (req, res) => {
    if (req.user.family.length >= MAX_FAMILY) return res.status(400).json({ code: 'FAMILY_FULL', message: 'The family list is full.' });
    return addToFamily(req, res);
};

const updatePerson = savePerson(false, (user, person, id) => {
    const existing = user.family.id(id);
    if (!existing) return false;
    Object.assign(existing, { guardianConfirmedAt: undefined, ...person });
});

const removePerson = async (req, res) => {
    const existing = req.user.family.id(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Person not found' });
    try {
        existing.deleteOne();
        await req.user.save();
        res.json({ success: true, data: toPublicProfile(req.user) });
    } catch (err) {
        console.error('Removing a person failed:', err.message);
        res.status(500).json({ message: 'Update Failed' });
    }
};

const syncFcmToken = async (req, res) => {
    const { token, language } = req.body || {};
    if (typeof token !== 'string' || !token || token.length > 4096) {
        return res.status(400).json({ message: "Invalid token" });
    }
    try {
        req.device.fcmToken = token;
        req.device.language = language === 'hi' ? 'hi' : 'en';
        await req.device.save();
        res.json({ success: true });
    } catch (err) {
        console.error('Token sync failed:', err.message);
        res.status(500).json({ message: "Token Sync Failed" });
    }
};

const readTimeZone = (req) => {
    const zone = req.headers['x-timezone'] || 'Asia/Kolkata';
    try { localDay(new Date(), zone); return zone; } catch { return 'Asia/Kolkata'; }
};

// 4. LOG PRODUCT (STREAK LOGIC HERE 🔥)
const logProduct = async (req, res) => {
    const { user } = req;
    const { barcode } = req.body || {};
    if (typeof barcode !== 'string' || !/^[0-9]{8,14}$/.test(barcode)) return res.status(400).json({ message: "Barcode required" });

    const userTimezone = readTimeZone(req);
    const today = localDay(new Date(), userTimezone);

    try {
        // Fetch Product Details
        const product = await findForUser(barcode, user);
        if (!product) return res.status(404).json({ message: "Product not found" });

        const verdict = evaluate(toEvaluable(product), user.healthProfile).status;

        // --- STREAK LOGIC START ---
        
        // 1. Check Date Gap
        const lastDateObj = user.lastLogDate;
        let lastDateLocal = null;
        
        // Convert the saved UTC Date object into the user's local timezone format (YYYY-MM-DD)
        if (lastDateObj) {
            lastDateLocal = localDay(lastDateObj, userTimezone);
        }

        let isStreakBroken = false;

        if (lastDateLocal !== today) {
            if (lastDateLocal) {
                // ✅ BUG FIX: Midnight edge cases and DST safe calculation
                const prev = new Date(lastDateLocal);
                const curr = new Date(today);
                
                // Ensure strictly midnight UTC comparison
                prev.setUTCHours(0, 0, 0, 0);
                curr.setUTCHours(0, 0, 0, 0);
                
                const diffTime = curr - prev;
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 

                if (diffDays > 1) {
                    // Missed a day -> Reset Streak
                    user.currentStreak = 1; // Start over today
                    isStreakBroken = true;
                } else {
                    // Consecutive day -> Increment Streak
                    user.currentStreak += 1;
                }
            } else {
                // First ever scan
                user.currentStreak = 1;
            }
            
            // ✅ BUG FIX: Store actual JS Date object instead of a String
            user.lastLogDate = new Date(); 
        }

        // --- DAILY LOG UPDATE ---
        let dayLog = user.dailyLog.find(d => d.date === today);
        if (!dayLog) {
            // Create new entry for today
            user.dailyLog.push({ date: today, products: [] });
            dayLog = user.dailyLog[user.dailyLog.length - 1];
        }

        // Add Product to today's log
        dayLog.products.push({
            barcode,
            name: product.name,
            verdict
        });
        
        const oldest = localDay(new Date(Date.now() - KEEP_LOG_DAYS * 24 * 60 * 60 * 1000), userTimezone);
        for (const old of user.dailyLog.filter(d => d.date < oldest)) old.deleteOne();

        // Update Best Streak
        if (user.currentStreak > user.bestStreak) {
            user.bestStreak = user.currentStreak;
        }

        await user.save();

        res.json({ 
            success: true, 
            message: "Logged", 
            currentStreak: user.currentStreak,
            itemsToday: dayLog.products.length,
            streakBroken: isStreakBroken 
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Log Failed" });
    }
};

// Notifications off for this phone
const removeFcmToken = async (req, res) => {
    try {
        req.device.fcmToken = undefined;
        await req.device.save();
        res.json({ success: true });
    } catch (err) {
        console.error('Token removal failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { removeFcmToken, getUserProfile, updateProfile, addPerson, updatePerson, removePerson, syncFcmToken, logProduct };
