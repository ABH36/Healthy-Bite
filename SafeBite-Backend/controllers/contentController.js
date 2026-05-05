const HealthCard = require('../models/HealthCard');
const Product = require('../models/productModel');
const Ingredient = require('../models/Ingredient');

// Security Key (Same as Admin Controller)
const ADMIN_SECRET = process.env.ADMIN_SECRET;

// @desc    Get Today's Health Card (Auto-Rotating with Language Support)
// @route   GET /api/content/daily-card?lang=en
const getDailyCard = async (req, res) => {
    try {
        const lang = req.query.lang || 'en';
        let query = { isActive: true, language: lang };
        let count = await HealthCard.countDocuments(query);

        if (count === 0 && lang !== 'en') {
            query = { isActive: true, language: 'en' };
            count = await HealthCard.countDocuments(query);
        }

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

        const today = new Date().getDate();
        const index = today % count;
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
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const unsafeList = await Product.find({ 
            'analysis.status': 'RED',
            updatedAt: { $gte: sevenDaysAgo } 
        })
        .limit(5)
        .select('name brand image analysis.harmfulIngredients analysis.status')
        .sort({ updatedAt: -1 });

        if (unsafeList.length === 0) {
            const fallbackList = await Product.find({ 'analysis.status': 'RED' })
                .limit(5)
                .select('name brand image analysis.harmfulIngredients analysis.status')
                .sort({ createdAt: -1 });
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
    // ✅ JWT Firewall already verified req.admin
    if (!req.admin || req.admin.role !== 'admin') {
        return res.status(403).json({ message: "Unauthorized: Admin Access Required" });
    }

    try {
        const { title, poisonName, damage, tip, type, language } = req.body;
        if (!title || !tip) {
            return res.status(400).json({ message: "Title and Tip are required" });
        }

        const card = await HealthCard.create({ 
            title: title.trim(), 
            poisonName: poisonName ? poisonName.trim() : "", 
            damage: damage ? damage.trim() : "", 
            tip: tip.trim(), 
            type: type || 'did_you_know',
            language: language || 'en'
        });

        res.status(201).json({ success: true, message: "Card Created!", data: card });
    } catch (error) { 
        console.error("Create Card Error:", error);
        res.status(500).json({ message: "Server Error" }); 
    }
};

// @desc    Get All Ingredients (For Offline Library)
// @route   GET /api/content/ingredients
const getAllIngredients = async (req, res) => {
    try {
        const ingredients = await Ingredient.find().sort({ name: 1 });
        res.json({ success: true, data: ingredients });
    } catch (err) {
        res.status(500).json({ message: "Error fetching ingredients" });
    }
};

module.exports = { getDailyCard, getWeeklyIndex, createCard, getAllIngredients };