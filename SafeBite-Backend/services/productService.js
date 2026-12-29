const axios = require('axios');
const openFoodFacts = require('../config/openFoodFacts');
const { DAY_MS } = require('../utils/days');
const Product = require('../models/Product');
const { evaluate, ENGINE_VERSION } = require('../engine/evaluate');
const { parseIngredients } = require('../engine/parse');
const { fromOpenFoodFacts, FIELDS } = require('../engine/fromOpenFoodFacts');

const DATA_VERSION = 2;
const REFRESH_AFTER_MS = 30 * DAY_MS; // recipes change

class LookupUnavailable extends Error {}

const toEvaluable = (product) => {
    const plain = product.toObject ? product.toObject() : product;
    return { ...plain, ingredientsText: plain.ingredientsText || (plain.ingredients || []).join(', ') };
};

// They limit requests per address, and all our users share the address of our server
let pausedUntil = 0;

// Returns product facts, or null when Open Food Facts does not know the barcode
const fetchFromOpenFoodFacts = async (barcode) => {
    if (Date.now() < pausedUntil) throw new LookupUnavailable();
    try {
        const { data } = await axios.get(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, {
            params: { fields: FIELDS },
            timeout: 7000,
            headers: openFoodFacts.headers()
        });
        return data.status === 1 ? fromOpenFoodFacts(data.product) : null;
    } catch (err) {
        if (err.response?.status === 404) return null;
        if (err.response?.status === 429) pausedUntil = Date.now() + Math.min(Number(err.response.headers?.['retry-after']) || 60, 300) * 1000;
        console.warn('Open Food Facts lookup failed:', err.response?.status || err.code || err.message);
        throw new LookupUnavailable();
    }
};

const toRecord = (facts, source, checkedAt = new Date()) => ({
    ...facts, source, partial: false, dataVersion: DATA_VERSION, checkedAt, analysis: { status: evaluate(facts).status, engineVersion: ENGINE_VERSION }
});

const save = (barcode, facts, source, partial = false) => Product.findOneAndUpdate(
    { barcode },
    { ...toRecord(facts, source), partial },
    { upsert: true, returnDocument: 'after', runValidators: true }
);

const findProduct = async (barcode) => {
    const saved = await Product.findOne({ barcode });
    const isCurrent = saved?.dataVersion === DATA_VERSION && !saved.partial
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
    if (!facts && saved.partial) return saved; // still incomplete, and says so
    // Known only to us, or our copy has more detail: keep it
    const { name, brand, image, ingredientsText } = toEvaluable(saved);
    return save(barcode, { ...facts, name, brand, image, ingredientsText }, saved.partial ? saved.source : 'manual', saved.partial);
};

const WORST_FIRST = ['AVOID', 'UNKNOWN', 'LIMIT', 'OK'];

// `people` is everyone the answer is for (see people.js). Nobody means a general answer.
const present = (product, people = []) => {
    const facts = toEvaluable(product);
    const answers = people.map(({ id, name, profile }) => ({ id, name, analysis: evaluate(facts, profile) }));
    const analysis = answers[0]?.analysis || evaluate(facts);
    return {
        barcode: facts.barcode,
        name: facts.name,
        brand: facts.brand,
        image: facts.image,
        ingredients: parseIngredients(facts.ingredientsText).items,
        source: facts.source,
        analysis,
        status: WORST_FIRST.find(s => answers.some(a => a.analysis.status === s)) || analysis.status,
        ...(answers.length > 1 && { people: answers })
    };
};

const MAX_BETTER = 3;

// Better options must be OK for the whole family, not just in general.
// Imported products are completed first, because their missing allergen tags could hide an allergy.
const findAlternatives = async (product, people) => {
    // Without an allergy in the family the missing tags change nothing, so nothing has to be looked up
    const hasAllergy = people.some(p => p.profile?.allergens?.length > 0);
    const isGood = (p) => present(p, people).status === 'OK';
    const narrowFirst = [...(product.categoryTags || [])].reverse().slice(0, 3);
    for (const tag of narrowFirst) {
        const candidates = await Product.find({
            categoryTags: tag,
            'analysis.status': 'OK',
            'analysis.engineVersion': ENGINE_VERSION,
            barcode: { $ne: product.barcode }
        }).sort({ partial: 1 }).limit(30).lean();
        const likely = candidates.filter(c => isGood({ ...c, partial: false })).slice(0, MAX_BETTER);
        const complete = await Promise.all(likely.map(c => (c.partial && hasAllergy ? findProduct(c.barcode).catch(() => null) : c)));
        const good = complete.filter(c => c && !(c.partial && hasAllergy) && isGood(c));
        if (good.length > 0) return good.map(c => present(c, people));
    }
    return [];
};

module.exports = { findProduct, findAlternatives, present, save, toRecord, toEvaluable, LookupUnavailable };
