const NON_FOOD = /^en:(?:.*-)?(?:cosmetics?|open-beauty-facts|soaps?|shampoos?|toothpastes?|detergents?|cleaning-products|pet-foods?|non-food-products)$/;
const POWDERS = ['en:instant-beverages', 'en:dehydrated-beverages', 'en:beverage-preparations', 'en:cocoa-and-chocolate-powders', 'en:powdered-beverages', 'en:dried-products-to-be-rehydrated', 'en:teas', 'en:coffees'];

// Community data contains typing mistakes. Impossible numbers are treated as missing.
const readNutrition = (n = {}) => {
    const value = (key) => {
        const v = n[key] === '' || n[key] == null ? NaN : Number(n[key]);
        return Number.isFinite(v) && v >= 0 && v <= 100 ? v : null;
    };
    let sugars = value('sugars_100g');
    let saturates = value('saturated-fat_100g');
    let salt = value('salt_100g');
    const carbs = value('carbohydrates_100g');
    const fat = value('fat_100g');
    if (sugars !== null && carbs !== null && sugars > carbs + 1) sugars = null;
    if (saturates !== null && fat !== null && saturates > fat + 0.5) saturates = null;
    if (salt !== null && salt > 40 && (carbs || fat)) salt = null;
    // Zero for everything usually means that nobody filled in the table
    const kcal = value('energy-kcal_100g') ?? Number(n['energy-kcal_100g'] || 0);
    if (!sugars && !saturates && !salt && !carbs && !fat && !kcal) return { sugars: null, saturates: null, salt: null };
    return { sugars, saturates, salt };
};

// Many Indian drinks have no category. "Sold in ml and mostly water, milk or juice" is a drink.
const looksLikeDrink = (raw) => /\d\s?(?:ml|l|ltr|litres?|liters?)\b/i.test(`${raw.quantity || ''} ${raw.product_name || ''}`)
    && /^\W*(?:ingredients\W*)?(?:\w+ )?(?:water|milk|toned milk|[a-z]+ juice)\b/i.test(raw.ingredients_text_en || raw.ingredients_text || '');

const fromOpenFoodFacts = (raw) => {
    const categories = raw.categories_tags || [];
    const isPowder = categories.some(c => POWDERS.includes(c));
    return {
        name: raw.product_name || raw.product_name_en || 'Unknown product',
        brand: raw.brands || '',
        image: raw.image_front_url || raw.image_url || '',
        ingredientsText: raw.ingredients_text_en || raw.ingredients_text || raw.ingredients_text_hi || '',
        allergenTags: raw.allergens_tags || [],
        traceTags: raw.traces_tags || [],
        labelTags: raw.labels_tags || [],
        categoryTags: categories,
        nutrition: readNutrition(raw.nutriments),
        isDrink: looksLikeDrink(raw) || (categories.includes('en:beverages') && !isPowder),
        isWater: categories.includes('en:waters') && !raw.ingredients_text,
        nonFood: categories.some(c => NON_FOOD.test(c))
    };
};

const FIELDS = 'product_name,quantity,product_name_en,brands,image_front_url,image_url,ingredients_text,ingredients_text_en,ingredients_text_hi,allergens_tags,traces_tags,labels_tags,categories_tags,nutriments';

module.exports = { fromOpenFoodFacts, readNutrition, FIELDS };
