const Product = require('../models/productModel');
const { calculateRisk } = require('../utils/riskEngine');


const CONDITIONS = ['Diabetes', 'Hypertension', 'Heart Disease', 'Kidney Issue', 'High Cholesterol'];
const ALLERGENS = ['Peanuts', 'Dairy', 'Gluten', 'Soy', 'Shellfish'];
const DIETS = ['No Preference', 'Vegetarian', 'Jain', 'Vegan'];
const GENDERS = ['Male', 'Female', 'Other'];

// Only these fields ever leave the server
const toPublicProfile = (user) => ({
    name: user.name,
    currentStreak: user.currentStreak,
    bestStreak: user.bestStreak,
    healthProfile: user.healthProfile,
    dailyLog: user.dailyLog
});

// 1. GET USER PROFILE (req.user is set by requireDevice)
const getUserProfile = (req, res) => {
    res.json({ success: true, data: toPublicProfile(req.user) });
};

// 2. UPDATE PROFILE
const updateProfile = async (req, res) => {
    const { name, age, gender, conditions = [], allergens = [], dietType = 'No Preference' } = req.body || {};

    const hasAge = age !== undefined && age !== null && age !== 0;
    const isListOf = (list, allowed) => Array.isArray(list) && list.every(item => allowed.includes(item));
    const valid = (name === undefined || (typeof name === 'string' && name.length <= 60))
        && (!hasAge || (Number.isInteger(age) && age > 0 && age <= 120))
        && (gender === undefined || GENDERS.includes(gender))
        && DIETS.includes(dietType)
        && isListOf(conditions, CONDITIONS)
        && isListOf(allergens, ALLERGENS);
    // Reject instead of silently dropping: a lost allergy would be dangerous
    if (!valid) return res.status(400).json({ message: "Please check the profile details." });

    try {
        if (name !== undefined) req.user.name = name.trim() || 'User';
        req.user.healthProfile = {
            age: hasAge ? age : undefined,
            gender,
            dietType,
            conditions: [...new Set(conditions)],
            allergens: [...new Set(allergens)]
        };
        await req.user.save();
        res.json({ success: true, data: toPublicProfile(req.user) });
    } catch (err) {
        console.error('Profile update failed:', err.message);
        res.status(500).json({ message: "Update Failed" });
    }
};

// 3. SYNC FCM TOKEN
const syncFcmToken = async (req, res) => {
    const { token } = req.body || {};
    if (typeof token !== 'string' || !token || token.length > 4096) {
        return res.status(400).json({ message: "Invalid token" });
    }
    try {
        req.user.fcmToken = token;
        await req.user.save();
        res.json({ success: true });
    } catch (err) {
        console.error('Token sync failed:', err.message);
        res.status(500).json({ message: "Token Sync Failed" });
    }
};

const localDay = (date, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);

const readTimeZone = (req) => {
    const zone = req.headers['x-timezone'] || 'Asia/Kolkata';
    try { localDay(new Date(), zone); return zone; } catch { return 'Asia/Kolkata'; }
};

// 4. LOG PRODUCT (STREAK LOGIC HERE 🔥)
const logProduct = async (req, res) => {
    const { user } = req;
    const { barcode } = req.body || {};
    if (typeof barcode !== 'string') return res.status(400).json({ message: "Barcode required" });

    const userTimezone = readTimeZone(req);
    const today = localDay(new Date(), userTimezone);

    try {
        // Fetch Product Details
        const product = await Product.findOne({ barcode });
        if (!product) return res.status(404).json({ message: "Product not found" });

        // Calculate Risk Score (Use Dynamic Engine for accuracy)
        const analysis = await calculateRisk(product.ingredients, user, product.category);
        const productScore = analysis.totalRiskScore;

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
            user.dailyLog.push({ date: today, products: [], totalPoisonScore: 0 });
            dayLog = user.dailyLog[user.dailyLog.length - 1];
        }

        // Add Product to today's log
        dayLog.products.push({
            barcode,
            name: product.name,
            riskScore: productScore
        });
        
        dayLog.totalPoisonScore += productScore;

        // 2. POISON OVERLOAD CHECK (User Rule: >100 Score = Streak Break)
        if (dayLog.totalPoisonScore > 100) {
            if (user.currentStreak > 0) {
                user.currentStreak = 0; // 💔 BROKEN!
                isStreakBroken = true;
            }
        }

        // Update Best Streak
        if (user.currentStreak > user.bestStreak) {
            user.bestStreak = user.currentStreak;
        }

        await user.save();

        res.json({ 
            success: true, 
            message: "Logged", 
            currentStreak: user.currentStreak,
            totalPoisonScore: dayLog.totalPoisonScore,
            streakBroken: isStreakBroken 
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Log Failed" });
    }
};

module.exports = { getUserProfile, updateProfile, syncFcmToken, logProduct };