const Ingredient = require('../models/Ingredient');

// 🩺 MEDICAL RULE BOOK (Existing)
const conditionRules = {
    'Diabetes': ['sugar', 'glucose', 'fructose', 'sucrose', 'corn syrup', 'maltodextrin', 'dextrose', 'honey', 'jaggery', 'added sugar', 'carbohydrate', 'sweetener', 'molasses', 'invert sugar'],
    'Hypertension': ['salt', 'sodium', 'baking soda', 'monosodium glutamate', 'msg', 'sodium benzoate', 'baking powder'],
    'Heart Disease': ['palm oil', 'palmolein', 'hydrogenated', 'trans fat', 'margarine', 'butter', 'ghee', 'cholesterol', 'red meat', 'beef', 'pork'],
    'High Cholesterol': ['palm oil', 'palmolein', 'red meat', 'butter', 'cheese', 'ghee', 'vanaspati', 'coconut oil'],
    'Kidney Issue': ['salt', 'sodium', 'potassium', 'protein isolate', 'phosphorus']
};

// ☠️ ALLERGEN SYNONYMS (Existing)
const allergenMap = {
  'peanuts': ['peanut','groundnut','arachis'],
  'milk': ['milk','dairy','lactose','whey','casein', 'cream', 'butter', 'ghee', 'cheese', 'curd', 'yogurt'],
  'gluten': ['wheat','maida','barley','rye','malt', 'atta', 'semolina', 'rava', 'flour', 'bread', 'biscuit'],
  'soy': ['soy','soya','soybean', 'tofu', 'lecithin', 'edamame'],
  'shellfish': ['shrimp','prawn','crab','lobster', 'clam', 'mussel', 'oyster', 'squid'],
  'dairy': ['milk','dairy','lactose','whey','casein', 'cream', 'butter']
};

// 👶 CHILD ZERO TOLERANCE LIST (Strictly Unsafe for <12)
const childStrictRules = ['caffeine', 'alcohol', 'energy drink', 'saccharin', 'aspartame', 'coffee', 'espresso', 'guarana', 'taurine'];

// 🥩 HIDDEN NON-VEG E-CODES & INGREDIENTS (Extended & Strict)
const nonVegCodes = [
    'e120', 'e441', 'e542', 'e631', 'e901', 'e904', 'e1000', 
    'gelatin', 'shellac', 'carmine', 'cochineal', 'rennet', 
    'animal fat', 'lard', 'tallow', 'pepsin', 'isinglass', 
    'bone char', 'carminic acid', 'beef', 'pork', 'chicken', 'fish', 'meat'
];

// 🧴 NON-EDIBLE CATEGORIES (New Feature)
const nonEdibleKeywords = ['soap', 'shampoo', 'detergent', 'cleaner', 'powder', 'cosmetic', 'toothpaste', 'lotion', 'face wash', 'scrub', 'balm', 'spray', 'repellent', 'sanitizer', 'handwash', 'harpic', 'domex', 'lizol'];

// 🧠 FUZZY INGREDIENT MATCHER
// Handles variations like: "Palm Oil" vs "Palmolein" vs "Palm Kernel Oil"
// Strategy: Token-based partial match + substring in both directions
const fuzzyMatch = (productIngredient, dbName, dbAliases = []) => {
    const pi = productIngredient.toLowerCase().trim();
    const name = dbName.toLowerCase().trim();
    const aliases = dbAliases.map(a => a.toLowerCase().trim());

    // 1. Exact match (fastest check first)
    if (pi === name) return true;

    // 2. Alias exact match
    if (aliases.includes(pi)) return true;

    // 3. Bidirectional substring match
    // e.g. 'palmolein' contains 'palm' OR 'palm oil' is in 'high oleic palm oil'
    if (pi.includes(name) || name.includes(pi)) return true;

    // 4. Alias substring match
    if (aliases.some(alias => pi.includes(alias) || alias.includes(pi))) return true;

    // 5. Token-based match: split DB name into words, check if ALL core tokens
    // appear in the product ingredient string (order-independent)
    // e.g. 'palm oil' tokens ['palm','oil'] both present in 'hydrogenated palm oil'
    const nameTokens = name.split(/\s+/).filter(t => t.length > 2); // skip short words like 'of'
    if (nameTokens.length > 1) {
        const allTokensPresent = nameTokens.every(token => pi.includes(token));
        if (allTokensPresent) return true;
    }

    return false;
};

const calculateRisk = async (ingredientsList, userProfile = null, category = "") => {
    // 1. Check if Product is Edible based on Category
    let isEdible = true;
    if (category) {
        const catLower = category.toLowerCase();
        if (nonEdibleKeywords.some(keyword => catLower.includes(keyword))) {
            isEdible = false;
        }
    }

    if (!ingredientsList || ingredientsList.length === 0) {
        return { 
            status: "SAFE", 
            totalRiskScore: 0, 
            isChildSafe: true, 
            isEdible: isEdible,
            isVegetarian: true,
            harmfulIngredients: [], 
            harmfulCount: 0 
        };
    }

    const productIngredients = ingredientsList.map(item => item.toLowerCase().trim());
    
    // Fetch detailed info from DB
    const allHarmful = await Ingredient.find({
        $or: [
            { name: { $in: productIngredients } },
            { aliases: { $in: productIngredients } }
        ]
    });

    let totalRiskScore = 0;
    let isChildSafe = true;
    let isVegetarian = true; 
    let status = "GREEN"; // Default Start
    
    const flaggedIngredients = [];

    // 🚨 FLAGS for Strict Overrides
    let personalizedRiskFound = false;
    let healthAlert = null; // New Object for Frontend Popup

    // --- A. NON-VEG CHECK (E-Codes & DB) ---
    productIngredients.forEach(ing => {
        // ✅ BUG FIX: Strict Word Boundary Matching to avoid false positives (e.g., 'gelatinized starch' !== 'gelatin')
        const isNonVegMatch = nonVegCodes.some(code => {
            const regex = new RegExp(`\\b${code}\\b`, 'i');
            return regex.test(ing);
        });

        if (isNonVegMatch) {
            isVegetarian = false;
            flaggedIngredients.push({
                name: ing,
                riskCategory: "Non-Veg Additive",
                riskLevel: 5,
                description: "Contains animal-derived ingredients or additives (e.g., insects, fat, or bones).",
                childUnsafe: false
            });
        }
    });

    // --- B. PERSONALIZED CHECKS (Strict Mode) ---
    if (userProfile && userProfile.healthProfile) {
        const { conditions, allergens, age, dietType } = userProfile.healthProfile;

        // 1. Diet Check (Veg/Jain vs Non-Veg)
        if (dietType && (dietType === 'Vegetarian' || dietType === 'Jain' || dietType === 'Vegan') && !isVegetarian) {
            totalRiskScore += 100;
            personalizedRiskFound = true;
            status = 'RED'; // Force Red
            healthAlert = { type: 'DIET', msg: `Violation: Contains Non-Veg Ingredients` };
        }

        // 2. Loop Ingredients for Health Matches
        productIngredients.forEach(ing => {
            
            // a. ALLERGY CHECK
            if (allergens && allergens.length > 0) {
                allergens.forEach(allergen => {
                    const keywords = allergenMap[allergen.toLowerCase()] || [allergen.toLowerCase()];
                    if (keywords.some(w => ing.includes(w))) {
                        flaggedIngredients.push({
                            name: ing,
                            riskCategory: "ALLERGY ALERT",
                            riskLevel: 100,
                            description: `⚠️ Contains ${allergen}. Deadly for you!`,
                            childUnsafe: true
                        });
                        totalRiskScore += 100;
                        personalizedRiskFound = true;
                        status = 'RED'; // Force Red
                        healthAlert = { type: 'ALLERGY', msg: `ALLERGY ALERT: Contains ${ing}` };
                    }
                });
            }

            // b. DISEASE CONDITION CHECK (Diabetes, BP, etc.)
            if (conditions && conditions.length > 0) {
                conditions.forEach(cond => {
                    const badWords = conditionRules[cond] || [];
                    if (badWords.some(bad => ing.includes(bad))) {
                        
                        // Check if already flagged to avoid duplicates
                        if (!flaggedIngredients.find(f => f.name === ing)) {
                            flaggedIngredients.push({
                                name: ing,
                                riskCategory: `${cond} Risk`,
                                riskLevel: 50,
                                description: `⚠️ DANGEROUS for your ${cond}.`,
                                childUnsafe: false
                            });
                            totalRiskScore += 50;
                            personalizedRiskFound = true;
                            status = 'RED'; // Force Red
                            healthAlert = { type: 'DISEASE', msg: `Health Hazard: Contains ${ing} (${cond})` };
                        }
                    }
                });
            }

            // c. CHILD SAFETY CHECK (< 12 Years)
            if (age && age < 12) {
                if (childStrictRules.some(rule => ing.includes(rule))) {
                    flaggedIngredients.push({
                        name: ing,
                        riskCategory: "Child Hazard",
                        riskLevel: 50,
                        description: `Contains ${ing}, unsafe for children.`,
                        childUnsafe: true
                    });
                    totalRiskScore += 50;
                    isChildSafe = false;
                }
            }
        });
    }

    // --- C. DB MATCHING & SCORE ACCUMULATION ---
    allHarmful.forEach(dbPoison => {
        // ✅ BUG FIX: Fuzzy matching - catches variations, not just exact matches
        const isPresent = productIngredients.some(pi => 
            fuzzyMatch(pi, dbPoison.name, dbPoison.aliases)
        );

        // Track which product ingredient triggered the match (for better UX)
        const matchedIngredient = isPresent 
            ? (productIngredients.find(pi => fuzzyMatch(pi, dbPoison.name, dbPoison.aliases)) || dbPoison.name)
            : null;

        if (isPresent) {
            // ✅ BUG FIX: Use Database 'isVegetarian' field
            if (dbPoison.isVegetarian === false) {
                isVegetarian = false;
            }

            // Check if already flagged by personalized logic
            const alreadyFlagged = flaggedIngredients.find(f => f.name === dbPoison.name);
            
            if (!alreadyFlagged) {
                totalRiskScore += dbPoison.riskLevel;
                
                if (dbPoison.childUnsafe) {
                    isChildSafe = false;
                    if (userProfile?.healthProfile?.age < 12) {
                        totalRiskScore += 20; 
                    }
                }

                // If DB says risk is HIGH, push status towards RED
                if (dbPoison.riskLevel >= 7) {
                    if (status !== 'RED') status = 'YELLOW';
                }

                flaggedIngredients.push({
                    name: dbPoison.name,
                    riskCategory: dbPoison.riskCategory,
                    riskLevel: dbPoison.riskLevel,
                    description: dbPoison.description,
                    childUnsafe: dbPoison.childUnsafe
                });
            }
        }
    });

    // --- D. FINAL VERDICT LOGIC ---
    
    // 1. Non-Edible Override
    if (!isEdible) {
        status = "SAFE"; // Not eaten, so ingredients don't matter for diet
    } 
    // 2. Personalized / Health Alert (Highest Priority)
    else if (personalizedRiskFound || healthAlert) {
        status = "RED"; 
    } 
    // 3. Score Based Calculation
    else {
        if (totalRiskScore >= 50) status = "RED";
        else if (totalRiskScore >= 20) status = "YELLOW";
        else status = "GREEN";
    }

    return {
        status,
        totalRiskScore: Math.min(totalRiskScore, 100),
        isChildSafe,
        isEdible,
        isVegetarian,
        harmfulIngredients: flaggedIngredients,
        healthAlert, // ✅ Passing this to Frontend
        harmfulCount: flaggedIngredients.length
    };
};

module.exports = { calculateRisk };