const User = require('../models/userModel');
const Product = require('../models/productModel');
const { calculateRisk } = require('../utils/riskEngine'); // To recalculate score dynamically

// 1. GET USER PROFILE (Includes Streak Data)
const getUserProfile = async (req, res) => {
    try {
        const { deviceId } = req.params;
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
        const { deviceId, name, age, gender, conditions, allergens, dietType } = req.body;
        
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
        const { deviceId, token } = req.body;
        await User.findOneAndUpdate({ deviceId }, { fcmToken: token }, { upsert: true });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ message: "Token Sync Failed" });
    }
};

// 4. LOG PRODUCT (STREAK LOGIC HERE 🔥)
const logProduct = async (req, res) => {
    const { deviceId, barcode } = req.body;
    const today = new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"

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
        const lastDate = user.lastLogDate;
        let isStreakBroken = false;
        let isNewDay = false;

        if (lastDate !== today) {
            isNewDay = true;
            if (lastDate) {
                const prev = new Date(lastDate);
                const curr = new Date(today);
                const diffTime = Math.abs(curr - prev);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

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
            user.lastLogDate = today; // Update last active date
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