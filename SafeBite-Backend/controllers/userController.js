const User = require('../models/userModel');
const Product = require('../models/productModel');
const { calculateRisk } = require('../utils/riskEngine');
const { extractDeviceId } = require('../utils/deviceHelper');


// 1. GET USER PROFILE (Includes Streak Data)
const getUserProfile = async (req, res) => {
    try {
        const deviceId = extractDeviceId(req);
        if (!deviceId) return res.status(400).json({ message: "Device ID required" });
        let user = await User.findOne({ deviceId });

        if (!user) {
            user = await User.create({ deviceId });
        }

        // Logic Check: If user opens app but missed yesterday's scan, UI should know (Optional, but handled in logProduct)
        
        res.json({ success: true, data: user });
    } catch (err) {
        res.status(500).json({ message: "Server Error" });
    }
};

// 2. UPDATE PROFILE
const updateProfile = async (req, res) => {
    try {
        const deviceId = extractDeviceId(req);
        if (!deviceId) return res.status(400).json({ message: "Device ID required" });
        const { name, age, gender, conditions, allergens, dietType } = req.body;
        
        const user = await User.findOneAndUpdate(
            { deviceId },
            { 
                name,
                healthProfile: { age, gender, conditions, allergens, dietType }
            },
            { new: true, upsert: true }
        );

        res.json({ success: true, data: user });
    } catch (err) {
        res.status(500).json({ message: "Update Failed" });
    }
};

// 3. SYNC FCM TOKEN
const syncFcmToken = async (req, res) => {
    try {
        const deviceId = extractDeviceId(req);
        if (!deviceId) return res.status(400).json({ message: "Device ID required" });
        const { token } = req.body;
        await User.findOneAndUpdate({ deviceId }, { fcmToken: token }, { upsert: true });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ message: "Token Sync Failed" });
    }
};

// 4. LOG PRODUCT (STREAK LOGIC HERE 🔥)
const logProduct = async (req, res) => {
    const deviceId = extractDeviceId(req);
    if (!deviceId) return res.status(400).json({ message: "Device ID required" });
    const { barcode } = req.body;
    
    // ✅ TIMEZONE HANDLING: Local Date instead of UTC Midnight
    const userTimezone = req.headers['x-timezone'] || 'Asia/Kolkata';
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: userTimezone }).format(new Date()); 

    try {
        let user = await User.findOne({ deviceId });
        if (!user) user = await User.create({ deviceId });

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
            lastDateLocal = new Intl.DateTimeFormat('en-CA', { timeZone: userTimezone }).format(lastDateObj);
        }

        let isStreakBroken = false;
        let isNewDay = false;

        if (lastDateLocal !== today) {
            isNewDay = true;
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