const Label = require('../models/Label');
const { findProduct, toEvaluable } = require('./productService');

const toProduct = (label, known) => ({
    barcode: label.barcode, name: label.name, brand: label.brand, image: known?.image || '',
    ingredientsText: label.ingredientsText, nutrition: label.nutrition, isDrink: label.isDrink,
    categoryTags: known?.categoryTags || [], allergenTags: known?.allergenTags || [], traceTags: known?.traceTags || [],
    source: 'label', partial: true // a photo can miss a word, so "no peanuts" is never promised
});

// The product as this user knows it: ours, or what they read from the pack when ours has no ingredients
const findForUser = async (barcode, user) => {
    const label = user && await Label.findOne({ user: user._id, barcode }).lean();
    let product = null;
    try { product = await findProduct(barcode); }
    catch (err) { if (!label) throw err; }
    if (label && !(product && toEvaluable(product).ingredientsText)) return toProduct(label, product);
    return product;
};

module.exports = { findForUser };
