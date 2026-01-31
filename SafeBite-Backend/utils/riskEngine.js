const Ingredient = require('../models/Ingredient');

// 🩺 MEDICAL RULE BOOK (Existing)
const conditionRules = {
    'Diabetes': ['sugar', 'glucose', 'fructose', 'sucrose', 'corn syrup', 'maltodextrin', 'dextrose', 'honey', 'jaggery', 'added sugar', 'carbohydrate', 'sweetener'],
    'Hypertension': ['salt', 'sodium', 'baking soda', 'monosodium glutamate', 'msg', 'sodium benzoate'],
    'Heart Disease': ['palm oil', 'palmolein', 'hydrogenated', 'trans fat', 'margarine', 'butter', 'ghee', 'cholesterol', 'red meat'],
    'High Cholesterol': ['palm oil', 'palmolein', 'red meat', 'butter', 'cheese', 'ghee', 'vanaspati'],
    'Kidney Issue': ['salt', 'sodium', 'potassium', 'protein isolate', 'phosphorus']
};

// ☠️ ALLERGEN SYNONYMS (Existing)
const allergenMap = {
  'peanuts': ['peanut','groundnut','arachis'],
  'milk': ['milk','dairy','lactose','whey','casein', 'cream', 'butter', 'ghee', 'cheese'],
  'gluten': ['wheat','maida','barley','rye','malt', 'atta', 'semolina', 'rava', 'flour'],
  'soy': ['soy','soya','soybean', 'tofu', 'lecithin'],
  'shellfish': ['shrimp','prawn','crab','lobster', 'clam', 'mussel', 'oyster'],
  'dairy': ['milk','dairy','lactose','whey','casein', 'cream', 'butter']
};

// 👶 CHILD ZERO TOLERANCE LIST (Strictly Unsafe for <12)
const childStrictRules = ['caffeine', 'alcohol', 'energy drink', 'saccharin', 'aspartame', 'coffee', 'espresso', 'guarana', 'taurine'];

// 🥩 HIDDEN NON-VEG E-CODES (New Feature)
const nonVegCodes = ['e120', 'e441', 'e542', 'e631', 'e901', 'e904', 'e1000', 'gelatin', 'shellac', 'carmine'];

// 🧴 NON-EDIBLE CATEGORIES (New Feature)
const nonEdibleKeywords = ['soap', 'shampoo', 'detergent', 'cleaner', 'powder', 'cosmetic', 'toothpaste', 'lotion', 'face wash', 'scrub', 'balm', 'spray', 'repellent', 'sanitizer', 'handwash', 'harpic', 'domex', 'lizol'];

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
            status: "GREEN", 
            totalRiskScore: 0, 
            isChildSafe: true, 
            isEdible: isEdible,
            isVegetarian: true,
            harmfulIngredients: [], 
            harmfulCount: 0 
        };
    }

    const productIngredients = ingredientsList.map(item => item.toLowerCase().trim());
    const allHarmful = await Ingredient.find({});

    let totalRiskScore = 0;
    let isChildSafe = true;
    let isVegetarian = true; // Default veg until proven guilty
    
    const flaggedIngredients = [];

    let personalizedRiskFound = false;
    let allergenFound = false;
    let childDangerFound = false;

    // --- A. NON-VEG CHECK (E-Codes) ---
    productIngredients.forEach(ing => {
        if (nonVegCodes.some(code => ing.includes(code))) {
            isVegetarian = false;
            flaggedIngredients.push({
                name: ing,
                riskCategory: "Non-Veg Additive",
                riskLevel: 5,
                description: "Contains animal-derived additives (e.g., insects or bones).",
                childUnsafe: false,
                isPersonalized: false
            });
        }
    });

    // --- B. PERSONALIZED CHECKS ---
    if (userProfile && userProfile.healthProfile) {
        const { conditions, allergens, age, dietType } = userProfile.healthProfile;

        // 1. Diet Check (If User is Pure Veg/Jain)
        if (dietType && (dietType === 'Vegetarian' || dietType === 'Jain') && !isVegetarian) {
            totalRiskScore += 100; // Immediate Red Flag for Diet Violation
            personalizedRiskFound = true;
        }

        productIngredients.forEach(ing => {
            // 2. ALLERGY CHECK
            if (allergens && allergens.length > 0) {
                allergens.forEach(allergen => {
                    const keywords = allergenMap[allergen.toLowerCase()] || [allergen.toLowerCase()];
                    if (keywords.some(w => ing.includes(w))) {
                        flaggedIngredients.push({
                            name: ing,
                            riskCategory: "ALLERGY ALERT",
                            riskLevel: 100, // Instant RED
                            description: `⚠️ Contains ${allergen}. Deadly for you!`,
                            childUnsafe: true,
                            isPersonalized: true
                        });
                        totalRiskScore += 100;
                        allergenFound = true;
                    }
                });
            }

            // 3. DISEASE CONDITION CHECK (Diabetes, BP, etc.)
            if (conditions && conditions.length > 0) {
                conditions.forEach(cond => {
                    const badWords = conditionRules[cond] || [];
                    badWords.forEach(bad => {
                        if (ing.includes(bad)) {
                            // Prevent duplicate flagging
                            if (!flaggedIngredients.find(f => f.name === ing && f.riskCategory.includes(cond))) {
                                flaggedIngredients.push({
                                    name: ing,
                                    riskCategory: `${cond} Risk`,
                                    riskLevel: 50, // HIGH Penalty for health condition mismatch
                                    description: `⚠️ Dangerous for your ${cond}.`,
                                    childUnsafe: false,
                                    isPersonalized: true
                                });
                                totalRiskScore += 50;
                                personalizedRiskFound = true;
                            }
                        }
                    });
                });
            }

            // 4. CHILD MODE (Age < 12)
            if (age && age < 12) {
                if (childStrictRules.some(rule => ing.includes(rule))) {
                    flaggedIngredients.push({
                        name: ing,
                        riskCategory: "Child Hazard",
                        riskLevel: 50, // High Penalty
                        description: `Contains ${ing}, unsafe for children.`,
                        childUnsafe: true,
                        isPersonalized: true
                    });
                    childDangerFound = true;
                    totalRiskScore += 50;
                }
            }
        });
    }

    // --- C. STANDARD DB CHECK ---
    productIngredients.forEach(prodIng => {
        const foundPoison = allHarmful.find(dbPoison => {
            if (prodIng === dbPoison.name) return true;
            if (dbPoison.aliases.includes(prodIng)) return true;
            return dbPoison.aliases.some(alias => prodIng.includes(alias));
        });

        if (foundPoison) {
            const alreadyFlagged = flaggedIngredients.find(i => i.name === foundPoison.name);
            if (!alreadyFlagged) {
                totalRiskScore += foundPoison.riskLevel;
                
                if (foundPoison.childUnsafe) {
                    isChildSafe = false;
                    if (userProfile?.healthProfile?.age < 12) {
                        childDangerFound = true;
                        totalRiskScore += 20; 
                    }
                }

                flaggedIngredients.push({
                    name: foundPoison.name,
                    riskCategory: foundPoison.riskCategory,
                    riskLevel: foundPoison.riskLevel,
                    description: foundPoison.description,
                    childUnsafe: foundPoison.childUnsafe
                });
            }
        }
    });

    // --- D. FINAL VERDICT ---
    let status = "GREEN";
    
    // Non-Edible Warning (Override)
    if (!isEdible) {
        status = "SAFE"; // Safe to use (externally), but marked not eatable in UI
    } 
    // Health Danger (Allergy, Child Hazard, or Personalized Risk)
    else if (allergenFound || childDangerFound || personalizedRiskFound) {
        status = "RED"; 
    } 
    // General High Risk
    else if (totalRiskScore >= 30) {
        status = "RED";
    } 
    // Moderate Risk
    else if (totalRiskScore >= 10) {
        status = "YELLOW";
    }

    // Child Safe Boolean
    if (childDangerFound) isChildSafe = false;

    return {
        status,
        totalRiskScore: Math.min(totalRiskScore, 100),
        isChildSafe,
        isEdible,
        isVegetarian,
        harmfulIngredients: flaggedIngredients,
        harmfulCount: flaggedIngredients.length,
        totalIngredientsScanned: productIngredients.length
    };
};

module.exports = { calculateRisk };