const Label = require('../models/Label');
const { findProduct, toEvaluable } = require('./productService');

const toProduct = (label, known) => ({
    barcode: label.barcode, name: label.name, brand: label.brand, image: known?.image || '',
    ingredientsText: label.ingredientsText, nutrition: label.nutrition, isDrink: label.isDrink,
    categoryTags: known?.categoryTags || [], allergenTags: known?.allergenTags || [], traceTags: known?.traceTags || [],
    source: 'label', partial: true // a photo can miss a word, so "no peanuts" is never promised
});

// Our ingredients and allergens stay. Only numbers we do not have are taken from the user's pack.
const fillNutrition = (product, label) => {
    const facts = toEvaluable(product);
    const nutrition = Object.fromEntries(['sugars', 'saturates', 'salt'].map(key => [key, facts.nutrition?.[key] ?? label.nutrition?.[key] ?? null]));
    return { ...facts, nutrition };
};

// The product as this user knows it: ours, completed with what they read from the pack
const findForUser = async (barcode, user) => {
    const label = user && await Label.findOne({ user: user._id, barcode }).lean();
    let product = null;
    try { product = await findProduct(barcode); }
    catch (err) { if (!label) throw err; }
    if (!label) return product;
    return product && toEvaluable(product).ingredientsText ? fillNutrition(product, label) : toProduct(label, product);
};

module.exports = { findForUser };
