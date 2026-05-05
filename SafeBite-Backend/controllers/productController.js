const Product = require('../models/productModel');
const User = require('../models/userModel');
const { calculateRisk } = require('../utils/riskEngine');
const { extractDeviceId } = require('../utils/deviceHelper');
const axios = require('axios');

// ✅ SMART ALTERNATIVES: Suggest SAME Category & SAFE Status products only
const findBetterAlternatives = async (category, currentStatus, currentBrand, userProfile = null) => {
    if (currentStatus === 'GREEN' || !category) return [];
    
    // Regex to match main category keywords
    const searchTerm = category.split(' ')[0]; 

    const query = {
        category: { $regex: searchTerm, $options: 'i' },
        'analysis.status': { $in: ['GREEN', 'SAFE'] },
        brand: { $ne: currentBrand }
    };

    // Filter by Diet Preference if set
    if (userProfile?.healthProfile?.dietType) {
        const diet = userProfile.healthProfile.dietType;
        if (diet === 'Vegetarian' || diet === 'Jain' || diet === 'Vegan') {
            query['analysis.isVegetarian'] = true;
        }
    }

    return await Product.find(query)
    .sort({ 'analysis.totalRiskScore': 1 }) // Lowest score first
    .limit(3)
    .select('name brand image analysis.totalRiskScore analysis.status category');
};

// ---------------------------------------------
// 1. GET PRODUCT BY BARCODE
// ---------------------------------------------
const getProductByBarcode = async (req, res) => {
    const { barcode } = req.params;
    
    // ✅ FIX: Centralized Device ID Extraction
    const deviceId = extractDeviceId(req);

    console.log(`🔍 SCAN Request: Barcode=${barcode}, DeviceID=${deviceId}`);

    try {
        if (!/^[0-9]{8,14}$/.test(barcode)) {
             return res.status(400).json({ message: "Invalid barcode format." });
        }

        // 1. FETCH USER PROFILE
        let userProfile = null;
        if (deviceId) {
            userProfile = await User.findOne({ deviceId });
            if (userProfile) {
                console.log(`👤 User Loaded: ${userProfile.name || 'Guest'} (Conditions: ${userProfile.healthProfile?.conditions?.length})`);
            }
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
            console.log(`✅ DB Hit: ${product.name}`);
            
            // ✅ DYNAMIC PERSONALIZATION LOGIC
            
            // Step 1: Run Risk Engine with User Profile
            const personalizedAnalysis = await calculateRisk(product.ingredients, userProfile, product.category);
            
            // Step 2: Merge Logic
            let finalAnalysis = { 
                ...product.analysis,
                harmfulIngredients: [...product.analysis.harmfulIngredients] // Clone array
            }; 

            // Step 3: Check for Personal Overrides
            if (personalizedAnalysis.healthAlert || personalizedAnalysis.status === 'RED') {
                console.log(`🚨 Personal Risk Detected: ${personalizedAnalysis.healthAlert?.msg}`);
                
                // FORCE RED if Personal Risk Found
                finalAnalysis.status = 'RED';
                finalAnalysis.healthAlert = personalizedAnalysis.healthAlert;
                finalAnalysis.totalRiskScore = Math.max(product.analysis.totalRiskScore, personalizedAnalysis.totalRiskScore);
                
                // Merge ingredients (DB + Personal) to show full picture
                personalizedAnalysis.harmfulIngredients.forEach(pItem => {
                    // Avoid duplicates based on name
                    if (!finalAnalysis.harmfulIngredients.some(dItem => dItem.name === pItem.name)) {
                        finalAnalysis.harmfulIngredients.push(pItem);
                    }
                });
            } else {
                // If User is Normal/Safe, keep DB Status but respect Child Safe flag
                if (personalizedAnalysis.isChildSafe === false) {
                    finalAnalysis.isChildSafe = false;
                }
            }
            
            // Alternatives Logic
            alternatives = await findBetterAlternatives(
                product.category, 
                finalAnalysis.status, 
                product.brand,
                userProfile
            );

            const responseData = product.toObject();
            responseData.analysis = finalAnalysis; // Send dynamic analysis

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

        let response;
        try {
            response = await axios.get(externalUrl, {
                timeout: 8000, // ✅ 8 second timeout - crash nahi hoga agar API slow ho
                headers: {
                    'User-Agent': 'SafeBite-App/2.0 (contact@safebite.app)' // Good citizen header
                }
            });
        } catch (apiError) {
            // ✅ Handle API-specific failures without crashing the whole request
            if (apiError.code === 'ECONNABORTED') {
                console.warn(`⏱️ OpenFoodFacts Timeout for barcode: ${barcode}`);
                return res.status(504).json({ 
                    success: false, 
                    message: "External food database is slow. Please try again in a moment." 
                });
            }
            if (apiError.response?.status === 429) {
                console.warn(`🚨 OpenFoodFacts Rate Limited`);
                return res.status(429).json({ 
                    success: false, 
                    message: "External API rate limit reached. Please wait a moment and try again." 
                });
            }
            // Generic external API failure - don't expose internals
            console.error(`❌ OpenFoodFacts API Error: ${apiError.message}`);
            return res.status(503).json({ 
                success: false, 
                message: "External food database is currently unavailable. Product could not be fetched." 
            });
        }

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
                const cats = externalData.categories.split(',');
                mainCategory = cats[cats.length - 1].trim(); 
            }

            // 1. Generic Analysis (Base)
            let standardAnalysis = {
                status: 'SAFE',
                totalRiskScore: 0,
                harmfulIngredients: [],
                isChildSafe: true,
                isEdible: true,
                isVegetarian: true
            };

            // Generic Risk Calc (No User)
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

            // 💾 SAVE TO DB (Save the Generic Analysis)
            // ✅ Wrap in try/catch - duplicate barcode on race condition should not crash
            let newProduct;
            try {
                newProduct = await Product.create({
                    barcode: barcode,
                    name: externalData.product_name || "Unknown Product",
                    brand: externalData.brands || "Unknown Brand",
                    image: externalData.image_url || externalData.image_front_url || "",
                    category: mainCategory,
                    ingredients: ingredientsArray,
                    analysis: standardAnalysis 
                });
                console.log("💾 Saved new product from API:", newProduct.name);
            } catch (dbError) {
                if (dbError.code === 11000) {
                    // Race condition: product was inserted by another request - just fetch it
                    newProduct = await Product.findOne({ barcode });
                    console.warn(`⚠️ Duplicate insert caught for barcode ${barcode}, using existing.`);
                } else {
                    throw dbError; // Re-throw unknown errors
                }
            }

            alternatives = await findBetterAlternatives(
                mainCategory, 
                personalizedAnalysis.status,
                newProduct.brand,
                userProfile
            );

            const responseData = newProduct.toObject();
            responseData.analysis = personalizedAnalysis;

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

        // ✅ SMART AUTO-ANALYSIS: Run risk engine on manual input
        const analysis = await calculateRisk(ingredientsArray, null, category || 'Packaged Food');

        const product = await Product.create({
            barcode,
            name,
            brand: brand || 'Generic',
            description,
            category: category || 'Packaged Food',
            ingredients: ingredientsArray,
            analysis: {
                ...analysis,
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
        // ✅ FIX: Extract Device ID here too for Library Personalization
        const deviceId = extractDeviceId(req);

        if (!query) return res.status(400).json({ message: "Ingredient required." });

        // Fetch User
        let userProfile = null;
        if (deviceId) {
            userProfile = await User.findOne({ deviceId });
        }

        // Get Products (Generic DB Data)
        const products = await Product.find({
            ingredients: { $regex: query, $options: 'i' }
        }).select('name brand image analysis.totalRiskScore analysis.status analysis.harmfulIngredients ingredients category description barcode'); 

        // ✅ FIX: Re-Calculate Risk for Search Results based on Profile
        // This ensures the library shows RED if the user has Diabetes, even if DB says GREEN
        const personalizedProducts = await Promise.all(products.map(async (p) => {
            const pObj = p.toObject();
            
            // Run risk engine
            const personalCheck = await calculateRisk(p.ingredients, userProfile, p.category);

            if (personalCheck.healthAlert || personalCheck.status === 'RED') {
                pObj.analysis.status = 'RED';
                pObj.analysis.healthAlert = personalCheck.healthAlert;
                
                // Merge harmful ingredients
                const combined = [...p.analysis.harmfulIngredients];
                personalCheck.harmfulIngredients.forEach(pi => {
                    if (!combined.some(ci => ci.name === pi.name)) combined.push(pi);
                });
                pObj.analysis.harmfulIngredients = combined;
            }
            
            return pObj;
        }));

        res.json({ success: true, count: personalizedProducts.length, data: personalizedProducts });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { getProductByBarcode, addProduct, searchByIngredient };