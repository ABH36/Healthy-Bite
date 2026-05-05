const { calculateRisk } = require('../utils/riskEngine');
const User = require('../models/userModel');
const { extractDeviceId } = require('../utils/deviceHelper');

// @desc    Analyze ingredients list for safety
// @route   POST /api/analyze
const analyzeIngredients = async (req, res) => {
    try {
        // ✅ UPDATE: 'category' bhi le sakte hain (Non-edible check ke liye)
        const { ingredients, category } = req.body;
        
        // ✅ UPDATE: Use centralized Device ID extraction
        const deviceId = extractDeviceId(req);

        if (!ingredients || ingredients.length === 0) {
            return res.status(400).json({ message: "Please provide an ingredient list." });
        }

        // 🛡️ SECURITY: Limit check
        if (ingredients.length > 50) {
            return res.status(400).json({ message: "Too many ingredients. Please scan a valid product." });
        }

        // 1. Fetch User Profile (For Diabetes, Allergy, Diet checks)
        let userProfile = null;
        if (deviceId) {
            userProfile = await User.findOne({ deviceId });
        }

        // 2. Pass User Profile & Category to Risk Engine
        // Ab ye personalized result dega (Red alerts for specific diseases)
        const analysisResult = await calculateRisk(ingredients, userProfile, category);

        res.json({
            success: true,
            ...analysisResult
        });

    } catch (error) {
        console.error("Analysis Error:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { analyzeIngredients };