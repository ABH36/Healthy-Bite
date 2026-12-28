const axios = require('axios');
const Product = require('../models/productModel');
const { evaluate, ENGINE_VERSION } = require('../engine/evaluate');
const { parseIngredients } = require('../engine/parse');
const { fromOpenFoodFacts, FIELDS } = require('../engine/fromOpenFoodFacts');

const DATA_VERSION = 2;
const REFRESH_AFTER_MS = 30 * 24 * 60 * 60 * 1000; // recipes change

class LookupUnavailable extends Error {}

const toEvaluable = (product) => {
    const plain = product.toObject ? product.toObject() : product;
    return { ...plain, ingredientsText: plain.ingredientsText || (plain.ingredients || []).join(', ') };
};

// Returns product facts, or null when Open Food Facts does not know the barcode
const fetchFromOpenFoodFacts = async (barcode) => {
    try {
        const { data } = await axios.get(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, {
            params: { fields: FIELDS },
            timeout: 7000,
            headers: { 'User-Agent': `HealthyBite/2.0${process.env.OFF_CONTACT ? ` (${process.env.OFF_CONTACT})` : ''}` }
        });
        return data.status === 1 ? fromOpenFoodFacts(data.product) : null;
    } catch (err) {
        if (err.response?.status === 404) return null;
        console.warn('Open Food Facts lookup failed:', err.code || err.response?.status || err.message);
        throw new LookupUnavailable();
    }
};

const save = (barcode, facts, source) => {
    const { status } = evaluate(facts);
    return Product.findOneAndUpdate(
        { barcode },
        { ...facts, source, dataVersion: DATA_VERSION, checkedAt: new Date(), analysis: { status, engineVersion: ENGINE_VERSION } },
        { upsert: true, returnDocument: 'after', runValidators: true }
    );
};

const findProduct = async (barcode) => {
    const saved = await Product.findOne({ barcode });
    const isCurrent = saved?.dataVersion === DATA_VERSION
        && (saved.source === 'manual' || Date.now() - saved.checkedAt < REFRESH_AFTER_MS);
    if (isCurrent) return saved;

    let facts;
    try {
        facts = await fetchFromOpenFoodFacts(barcode);
    } catch (err) {
        if (saved) return saved; // an older copy is better than nothing
        throw err;
    }

    if (facts && (facts.ingredientsText || !saved)) return save(barcode, facts, 'openfoodfacts');
    if (!saved) return null;
    // Known only to us, or our copy has more detail: keep it
    const { name, brand, image, ingredientsText } = toEvaluable(saved);
    return save(barcode, { ...facts, name, brand, image, ingredientsText }, 'manual');
};

const present = (product, profile) => {
    const facts = toEvaluable(product);
    return {
        barcode: facts.barcode,
        name: facts.name,
        brand: facts.brand,
        image: facts.image,
        ingredients: parseIngredients(facts.ingredientsText).items,
        source: facts.source,
        analysis: evaluate(facts, profile)
    };
};

// Better options must be OK for this user, not just in general
const findAlternatives = async (product, profile) => {
    const narrowFirst = [...(product.categoryTags || [])].reverse().slice(0, 3);
    for (const tag of narrowFirst) {
        const candidates = await Product.find({
            categoryTags: tag,
            'analysis.status': 'OK',
            'analysis.engineVersion': ENGINE_VERSION,
            barcode: { $ne: product.barcode }
        }).limit(30).lean();
        const good = candidates.map(c => present(c, profile)).filter(c => c.analysis.status === 'OK').slice(0, 3);
        if (good.length > 0) return good;
    }
    return [];
};

module.exports = { findProduct, findAlternatives, present, save, toEvaluable, LookupUnavailable };
