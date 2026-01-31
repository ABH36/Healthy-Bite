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
            
            // ✅ DYNAMIC PERSONALIZATION LOGIC (The Fix)
            
            // Step 1: Run Risk Engine with User Profile
            const personalizedAnalysis = await calculateRisk(product.ingredients, userProfile, product.category);
            
            // Step 2: Merge Logic
            let finalAnalysis = { ...product.analysis }; // Start with DB analysis

            // Step 3: Check for Personal Overrides
            if (personalizedAnalysis.healthAlert || personalizedAnalysis.status === 'RED') {
                // FORCE RED if Personal Risk Found
                finalAnalysis.status = 'RED';
                finalAnalysis.healthAlert = personalizedAnalysis.healthAlert;
                finalAnalysis.totalRiskScore = Math.max(product.analysis.totalRiskScore, personalizedAnalysis.totalRiskScore);
                
                // Merge ingredients (DB + Personal) to show full picture
                const combinedIngredients = [...product.analysis.harmfulIngredients];
                personalizedAnalysis.harmfulIngredients.forEach(pItem => {
                    // Avoid duplicates based on name
                    if (!combinedIngredients.some(dItem => dItem.name === pItem.name)) {
                        combinedIngredients.push(pItem);
                    }
                });
                finalAnalysis.harmfulIngredients = combinedIngredients;
            } else {
                // If User is Normal/Safe, keep DB Status
                // BUT, ensure isChildSafe flag respects the personal calculation logic
                if (personalizedAnalysis.isChildSafe === false) {
                    finalAnalysis.isChildSafe = false;
                }
            }
            
            // Alternatives Logic
            alternatives = await findBetterAlternatives(
                product.category, 
                finalAnalysis.status, 
                product.brand 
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
                // Generic check (no profile)
                standardAnalysis = await calculateRisk(ingredientsArray, null, mainCategory);
            } else {
                standardAnalysis.message = "Ingredients list not found in database, verify manually.";
            }
            standardAnalysis.cachedAt = new Date();

            // 2. Personalized Analysis (For Immediate Response)
            let personalizedAnalysis = standardAnalysis;
            if (ingredientsArray.length > 0) {
                // Specific check (with profile)
                personalizedAnalysis = await calculateRisk(ingredientsArray, userProfile, mainCategory);
            }

            // 💾 SAVE TO DB (Store generic analysis)
            const newProduct = await Product.create({
                barcode: barcode,
                name: externalData.product_name || "Unknown Product",
                brand: externalData.brands || "Unknown Brand",
                image: externalData.image_url || externalData.image_front_url || "",
                category: mainCategory,
                ingredients: ingredientsArray,
                analysis: standardAnalysis 
            });

            console.log("💾 Saved new product from API:", newProduct.name);

            alternatives = await findBetterAlternatives(
                mainCategory, 
                personalizedAnalysis.status,
                newProduct.brand
            );

            const responseData = newProduct.toObject();
            responseData.analysis = personalizedAnalysis; // Send personalized data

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
                isVegetarian: true,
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

        // ✅ FIX: Added 'analysis.harmfulIngredients' to prevent Black Screen on frontend
        const products = await Product.find({
            ingredients: { $regex: query, $options: 'i' }
        }).select('name brand image analysis.totalRiskScore analysis.status analysis.harmfulIngredients ingredients category description'); 

        res.json({ success: true, count: products.length, data: products });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { getProductByBarcode, addProduct, searchByIngredient };