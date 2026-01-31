const HealthCard = require('../models/HealthCard');
const Product = require('../models/productModel');

// Security Key (Same as Admin Controller)
const ADMIN_SECRET = process.env.ADMIN_SECRET;

// @desc    Get Today's Health Card (Auto-Rotating with Language Support)
// @route   GET /api/content/daily-card?lang=en
const getDailyCard = async (req, res) => {
    try {
        // ✅ FIX: Language Support (Frontend se ?lang=hi aayega)
        const lang = req.query.lang || 'en';

        // 1. Pehle requested language mein cards dhundo
        let query = { isActive: true, language: lang };
        let count = await HealthCard.countDocuments(query);

        // 2. Fallback: Agar Hindi card nahi mila, to English dikha do
        if (count === 0 && lang !== 'en') {
            query = { isActive: true, language: 'en' };
            count = await HealthCard.countDocuments(query);
        }

        // 3. Fallback: Agar DB bilkul khali hai (No cards at all)
        if (count === 0) {
            return res.json({
                success: true,
                data: {
                    title: lang === 'hi' ? "सेफबाइट में स्वागत है" : "Welcome to SafeBite",
                    poisonName: lang === 'hi' ? "छुपी हुई चीनी" : "Hidden Sugar",
                    damage: lang === 'hi' ? "इन्सुलिन स्पाइक्स का कारण" : "Causes Insulin Spikes",
                    tip: lang === 'hi' ? "हमेशा 'Added Sugar' लेबल चेक करें" : "Always check labels for 'Added Sugar'",
                    type: "did_you_know",
                    image: null
                }
            });
        }

        // Math magic: Aaj ki taareekh (Date) ke hisaab se index chuno
        const today = new Date().getDate(); // 1 to 31
        const index = today % count; // Modulo ensures we never go out of bounds

        // Skip to that index and pick one
        const cards = await HealthCard.find(query).skip(index).limit(1);
        
        res.json({ success: true, data: cards[0] });

    } catch (error) { 
        console.error("Daily Card Error:", error);
        res.status(500).json({ message: "Server Error" }); 
    }
};

// @desc    Get Weekly Unsafe Food Index (Real Data)
// @route   GET /api/content/weekly-index
const getWeeklyIndex = async (req, res) => {
    try {
        // ✅ FIX: Real Weekly Data (Last 7 Days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        const unsafeList = await Product.find({ 
            'analysis.status': 'RED',
            updatedAt: { $gte: sevenDaysAgo } 
        })
        .limit(5)
        .select('name brand image analysis.harmfulIngredients analysis.status')
        .sort({ updatedAt: -1 }); // Newest first

        // Fallback: Agar pichle 7 din me kuch nahi mila, to General RED dikha do
        if (unsafeList.length === 0) {
            const fallbackList = await Product.find({ 'analysis.status': 'RED' })
                .limit(5)
                .select('name brand image analysis.harmfulIngredients analysis.status')
                .sort({ createdAt: -1 }); // Newest added
            
            return res.json({ success: true, data: fallbackList });
        }

        res.json({ success: true, data: unsafeList });
    } catch (error) { 
        console.error("Weekly Index Error:", error);
        res.status(500).json({ message: "Server Error" }); 
    }
};

// @desc    Create Card (Secured)
// @route   POST /api/content/card
const createCard = async (req, res) => {
    // 🔒 Security Check (Manual check is fine here if not using middleware on route)
    const secret = req.headers['x-admin-secret'];
    if (!secret || secret !== ADMIN_SECRET) {
        return res.status(403).json({ message: "Unauthorized: Admin Secret Required" });
    }

    try {
        const { title, poisonName, damage, tip, type, language } = req.body;

        // Validation
        if (!title || !tip) {
            return res.status(400).json({ message: "Title and Tip are required" });
        }

        const card = await HealthCard.create({ 
            title: title.trim(), 
            poisonName: poisonName ? poisonName.trim() : "", 
            damage: damage ? damage.trim() : "", 
            tip: tip.trim(), 
            type: type || 'did_you_know',
            language: language || 'en' // Admin can set 'hi' or 'en'
        });

        res.status(201).json({ success: true, message: "Card Created!", data: card });
    } catch (error) { 
        console.error("Create Card Error:", error);
        res.status(500).json({ message: "Server Error" }); 
    }
};

module.exports = { getDailyCard, getWeeklyIndex, createCard };