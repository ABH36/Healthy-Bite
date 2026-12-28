const HealthCard = require('../models/HealthCard');
const { guide } = require('../engine/guide');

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
                    title: lang === 'hi' ? "हेल्दीबाइट में स्वागत है" : "Welcome to HealthyBite",
                    poisonName: lang === 'hi' ? "छुपी हुई चीनी" : "Hidden sugar",
                    damage: lang === 'hi' ? "चीनी के कई नाम होते हैं" : "Sugar has many names on labels",
                    tip: lang === 'hi' ? "पहली तीन सामग्रियां देखें। उनमें चीनी है तो वह मुख्य सामग्री है।" : "Look at the first three ingredients. If sugar is there, it is a main ingredient.",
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

// @desc    Create Card (Secured)
// @route   POST /api/content/card
const createCard = async (req, res) => {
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

// @desc    Ingredient guide (also saved on the phone for offline use)
// @route   GET /api/content/ingredients
const getAllIngredients = (req, res) => res.json({ success: true, data: guide });

module.exports = { getDailyCard, createCard, getAllIngredients };