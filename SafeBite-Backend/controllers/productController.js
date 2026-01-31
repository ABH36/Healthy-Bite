const Product = require('../models/productModel');
const User = require('../models/userModel');
const { calculateRisk } = require('../utils/riskEngine');
const axios = require('axios');

// ✅ SMART ALTERNATIVES: Suggest SAME Category & SAFE Status products only
const findBetterAlternatives = async (category, currentStatus, currentBrand) => {
    if (currentStatus === 'GREEN' || !category) return [];
    
    // Regex to match main category keywords (e.g., "Noodles" from "Instant Noodles")
    const searchTerm = category.split(' ')[0]; 

    return await Product.find({
        category: { $regex: searchTerm, $options: 'i' }, // Matches related category
        'analysis.status': { $in: ['GREEN', 'SAFE'] }, // Only Safe items
        brand: { $ne: currentBrand } // Different brand
    })
    .limit(3)
    .select('name brand image analysis.totalRiskScore category');
};

// ---------------------------------------------
// 1. GET PRODUCT BY BARCODE
// ---------------------------------------------
const getProductByBarcode = async (req, res) => {
    const { barcode } = req.params;
    const deviceId = req.headers['x-device-id']; 

    try {
        if (!/^[0-9]{8,14}$/.test(barcode)) {
             return res.status(400).json({ message: "Invalid barcode format." });
        }

        // 1. FETCH USER PROFILE
        let userProfile = null;
        if (deviceId) {
            userProfile = await User.findOne({ deviceId });
        }

        const cleanBarcode = barcode.trim();
        
        let product = await Product.findOne({
            $or: [
                { barcode: cleanBarcode },
                { barcode: Number(cleanBarcode) }
            ]
        });

        let alternatives = [];

        // -----------------------
        // SCENARIO 1: LOCAL DB MATCH
        // -----------------------
        if (product) {
            console.log("✅ Local DB Hit:", product.name);
            
            // Re-calculate risk on the fly for personalization (Diabetes/Allergy)
            const personalizedAnalysis = await calculateRisk(product.ingredients, userProfile, product.category);
            
            alternatives = await findBetterAlternatives(
                product.category, 
                personalizedAnalysis.status, 
                product.brand 
            );

            const responseData = product.toObject();
            responseData.analysis = personalizedAnalysis; // Override static analysis with personalized one

            return res.json({
                success: true,
                source: "SafeBite_Local_DB",
                data: responseData,
                alternatives: alternatives 
            });
        }

        // -----------------------
        // SCENARIO 2: EXTERNAL API (OpenFoodFacts)
        // -----------------------
        console.log(`🌐 Searching OpenFoodFacts for: ${barcode}...`);
        const externalUrl = `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`; 
        const response = await axios.get(externalUrl);

        if (response.data.status === 1) {
            const externalData = response.data.product;

            let ingredientsText = 
                externalData.ingredients_text_en || 
                externalData.ingredients_text || 
                externalData.ingredients_text_hi || 
                "";

            let ingredientsArray = [];
            if (ingredientsText) {
                ingredientsArray = ingredientsText
                    .replace(/[()]/g, '') // Remove brackets
                    .split(',')
                    .map(i => i.trim())
                    .filter(Boolean);
            }

            let mainCategory = "Snacks";
            if (externalData.categories) {
                // Pick the most relevant category (usually the last specific one)
                const cats = externalData.categories.split(',');
                mainCategory = cats[cats.length - 1].trim(); 
            }

            // 1. Standard Analysis (Base)
            let standardAnalysis = {
                status: 'SAFE',
                totalRiskScore: 0,
                harmfulIngredients: [],
                isChildSafe: true,
                isEdible: true,
                isVegetarian: true
            };

            if (ingredientsArray.length > 0) {
                standardAnalysis = await calculateRisk(ingredientsArray, null, mainCategory);
            } else {
                standardAnalysis.message = "Ingredients list not found in database, verify manually.";
            }
            standardAnalysis.cachedAt = new Date();

            // 2. Personalized Analysis (For Immediate Response)
            let personalizedAnalysis = standardAnalysis;
            if (ingredientsArray.length > 0) {
                personalizedAnalysis = await calculateRisk(ingredientsArray, userProfile, mainCategory);
            }

            // 💾 SAVE TO DB
            const newProduct = await Product.create({
                barcode: barcode,
                name: externalData.product_name || "Unknown Product",
                brand: externalData.brands || "Unknown Brand",
                image: externalData.image_url || externalData.image_front_url || "",
                category: mainCategory,
                ingredients: ingredientsArray,
                analysis: standardAnalysis // Save the generic analysis to DB
            });

            console.log("💾 Saved new product from API:", newProduct.name);

            alternatives = await findBetterAlternatives(
                mainCategory, 
                personalizedAnalysis.status,
                newProduct.brand
            );

            const responseData = newProduct.toObject();
            responseData.analysis = personalizedAnalysis; // Send personalized data to frontend

            return res.json({
                success: true,
                source: "OpenFoodFacts_API",
                data: responseData,
                alternatives: alternatives
            });
        }

        return res.status(404).json({ success: false, message: "Product not found." });

    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// ---------------------------------------------
// 2. ADD PRODUCT (ADMIN PANEL SUPPORT)
// ---------------------------------------------
const addProduct = async (req, res) => {
    try {
        const { barcode, name, ingredients, brand, riskLevel, poisonScore, description, category } = req.body;

        if (!barcode || !name) {
            return res.status(400).json({ message: "Barcode and Name required." });
        }

        const ingredientsArray = typeof ingredients === "string"
            ? ingredients.split(',').map(i => i.trim()).filter(Boolean)
            : Array.isArray(ingredients) ? ingredients : [];

        const score = Number(poisonScore) || 0;
        const status = ['SAFE','MODERATE','HIGH','GREEN','YELLOW','RED'].includes(riskLevel) ? riskLevel : 'SAFE';

        // Recalculate basic flags based on inputs
        const isEdible = !['soap', 'shampoo', 'cleaner'].some(c => (category || "").toLowerCase().includes(c));

        const product = await Product.create({
            barcode,
            name,
            brand: brand || 'Generic',
            description,
            category: category || 'Packaged Food',
            ingredients: ingredientsArray,
            analysis: {
                status,
                totalRiskScore: score,
                harmfulIngredients: [],
                isChildSafe: score < 30,
                isEdible: isEdible,
                isVegetarian: true, // Admin can update this manually later if needed
                cachedAt: new Date()
            }
        });

        return res.status(201).json({ success: true, data: product });

    } catch (err) {
        console.error("❌ ADD PRODUCT CRASH:", err);
        return res.status(500).json({ message: "DB Error", error: err.message });
    }
};

// ---------------------------------------------
// 3. SEARCH BY INGREDIENT (Poison Library)
// ---------------------------------------------
const searchByIngredient = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query) return res.status(400).json({ message: "Ingredient required." });

        const products = await Product.find({
            ingredients: { $regex: query, $options: 'i' }
        }).select('name brand image analysis.totalRiskScore analysis.status ingredients category description'); // Added category & description

        res.json({ success: true, count: products.length, data: products });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { getProductByBarcode, addProduct, searchByIngredient };