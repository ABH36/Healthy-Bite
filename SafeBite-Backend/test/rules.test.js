const { test } = require('node:test');
const assert = require('node:assert/strict');
const { evaluate, ALLERGENS } = require('../engine/evaluate');
const { fromOpenFoodFacts, readNutrition } = require('../engine/fromOpenFoodFacts');
const { parseIngredients, isReadable } = require('../engine/parse');
const { FACTS } = require('../engine/additives');

const LOW = { sugars: 1, saturates: 0.5, salt: 0.1 };
const food = (ingredientsText, extra = {}) => ({ ingredientsText, nutrition: LOW, ...extra });
const verdict = (text, profile, extra) => evaluate(food(text, extra), profile).status;
const allergy = (...allergens) => ({ allergens });
const diet = (dietType) => ({ dietType });

const MAGGI = 'NOODLES: Refined wheat flour (Maida), Palm oil, lodized salt, Wheat gluten, Thickeners (508 & 412). Acidity regulators (501(i) & 500(i)) and Humectant (451(i)). MASALA TASTEMAKER: Mixed spices (25.6%) (Onion powder, Coriander powder), Hydrolysed groundnut protein, Sugar, Starch, Flavour enhancer (635), Colour (150d).';

// Each row: ingredient text, allergy, expected verdict
const ALLERGY_CASES = [
    ['Rice, Hydrolysed groundnut protein', 'Peanuts', 'AVOID'],
    ['Sugar, PEANUTS (30%)', 'Peanuts', 'AVOID'],
    ['Besan, moongphali, salt', 'Peanuts', 'AVOID'],
    ['Rice, salt. Contains Nut', 'Peanuts', 'AVOID'],
    ['Rice, salt. May contain traces of nuts', 'Peanuts', 'AVOID'],
    ['Sugar, cashew nuts, salt', 'Peanuts', 'OK'],
    ['Rice, coconut, nutmeg, salt', 'Peanuts', 'OK'],
    ['Sugar, cashew nuts, salt', 'Tree Nuts', 'AVOID'],
    ['Besan, badam, sugar', 'Tree Nuts', 'AVOID'],
    ['Rice, salt. Contains Nut', 'Tree Nuts', 'AVOID'],
    ['Rice, coconut, nutmeg, salt', 'Tree Nuts', 'OK'],
    ['Rice, peanuts, salt', 'Tree Nuts', 'OK'],
    ['Wheat, MILK SOLIDS', 'Dairy', 'AVOID'],
    ['Rice, ghee', 'Dairy', 'AVOID'],
    ['Rice, paneer', 'Dairy', 'AVOID'],
    ['Rice, cheese powder', 'Dairy', 'AVOID'],
    ['Sugar, whey protein', 'Dairy', 'AVOID'],
    ['Sugar, sodium caseinate', 'Dairy', 'AVOID'],
    ['Gur, khoya, elaichi, sugar', 'Dairy', 'AVOID'],
    ['Sugar free from trans fat, milk solids', 'Dairy', 'AVOID'],
    ['Rice, dairy free milk chocolate', 'Dairy', 'AVOID'],
    ['Rice, coconut milk, salt', 'Dairy', 'OK'],
    ['Sugar, cocoa butter', 'Dairy', 'OK'],
    ['Peanut butter, salt', 'Dairy', 'OK'],
    ['Rice, soy milk powder', 'Dairy', 'OK'],
    ['Water, sugar, creamer', 'Dairy', 'UNKNOWN'],
    ['Refined wheat flour (Maida)', 'Gluten', 'AVOID'],
    ['Sooji, sugar', 'Gluten', 'AVOID'],
    ['Rolled oats', 'Gluten', 'AVOID'],
    ['Rice, malt extract', 'Gluten', 'AVOID'],
    ['Buckwheat flour, salt', 'Gluten', 'OK'],
    ['Gluten free oats, salt', 'Gluten', 'OK'],
    ['Ragi atta, salt', 'Gluten', 'OK'],
    ['Corn, maltodextrin, salt', 'Gluten', 'OK'],
    ['Flour, salt', 'Gluten', 'UNKNOWN'],
    ['Rice, soya chunks', 'Soy', 'AVOID'],
    ['Sugar, cocoa, soy lecithin', 'Soy', 'AVOID'],
    ['Sugar, cocoa, emulsifier (322)', 'Soy', 'UNKNOWN'],
    ['Sugar, cocoa, sunflower lecithin (INS 322)', 'Soy', 'OK'],
    ['Flour, egg powder', 'Eggs', 'AVOID'],
    ['Oil, mayonnaise', 'Eggs', 'AVOID'],
    ['Oil, eggless mayonnaise', 'Eggs', 'OK'],
    ['Eggplant, salt', 'Eggs', 'OK'],
    ['Water, anchovy extract', 'Fish', 'AVOID'],
    ['Rice, prawn powder', 'Shellfish', 'AVOID'],
    ['Oyster mushroom, salt', 'Shellfish', 'OK'],
    ['Rice, til, salt', 'Sesame', 'AVOID'],
    ['Oil, mustard seeds', 'Mustard', 'AVOID'],
    ['Rice, mixed spices, salt', 'Mustard', 'UNKNOWN'],
    ['Flour, dough conditioner (223)', 'Sulphites', 'AVOID'],
    ['Rice, salt. Made in a facility that also processes milk and soy', 'Dairy', 'AVOID']
];

const DIET_CASES = [
    ['Whey protein, sugar', 'Vegan', 'AVOID'], ['Rice, honey', 'Vegan', 'AVOID'], ['Rice, egg', 'Vegan', 'AVOID'],
    ['Rice, coconut milk', 'Vegan', 'OK'], ['Sugar, shellac', 'Vegan', 'AVOID'],
    ['Rice, egg powder', 'Vegetarian', 'AVOID'], ['Rice, egg powder', 'Eggetarian', 'OK'],
    ['Milk, honey', 'Vegetarian', 'OK'], ['Sugar, gelatin', 'Vegetarian', 'AVOID'], ['Sugar, gelatine', 'Eggetarian', 'AVOID'],
    ['Gelatinized starch, sugar', 'Vegetarian', 'OK'], ['Sugar, colour (120)', 'Vegetarian', 'AVOID'],
    ['Rice, flavour enhancer (INS 631)', 'Vegetarian', 'UNKNOWN'], ['Rice, flavour enhancer (627 & 631)', 'Vegetarian', 'UNKNOWN'],
    ['Flour, emulsifier of vegetable origin (INS 472e)', 'Vegetarian', 'OK'], ['Milk, microbial rennet, salt', 'Vegetarian', 'OK'],
    ['Rice, chicken masala', 'Vegetarian', 'OK'], ['Rice, chicken, salt', 'Vegetarian', 'AVOID'],
    ['Potato (89%), palmolein, salt', 'Jain', 'AVOID'], ['Rice, onion powder', 'Jain', 'AVOID'], ['Besan, lahsun, salt', 'Jain', 'AVOID'],
    ['Rice, garlic', 'Jain', 'AVOID'], ['Rice, honey', 'Jain', 'AVOID'], ['Rice, spices & condiments, salt', 'Jain', 'UNKNOWN'],
    ['Moong dal, palm oil, black salt', 'Jain', 'OK']
];

for (const [text, name, expected] of ALLERGY_CASES) {
    test(`${name} allergy: "${text}" is ${expected}`, () => assert.equal(verdict(text, allergy(name)), expected));
}
for (const [text, name, expected] of DIET_CASES) {
    test(`${name}: "${text}" is ${expected}`, () => assert.equal(verdict(text, diet(name)), expected));
}

test('the real Maggi label is never shown as OK', () => {
    const maggi = food(MAGGI, { nutrition: { sugars: 1.8, saturates: 8.2, salt: 2.5 } });
    assert.equal(evaluate(maggi).status, 'LIMIT');
    assert.equal(evaluate(maggi, allergy('Peanuts')).status, 'AVOID');
    assert.equal(evaluate(maggi, diet('Jain')).status, 'AVOID');
    assert.equal(evaluate(maggi, { watch: ['Salt'] }).status, 'AVOID');
});

test('missing or unreadable information is never OK', () => {
    assert.equal(verdict('', null), 'UNKNOWN');
    assert.equal(verdict('', allergy('Peanuts')), 'UNKNOWN');
    assert.equal(verdict('', diet('Vegan')), 'UNKNOWN');
    assert.equal(verdict('Rice, salt', null, { nutrition: {} }), 'UNKNOWN');
    assert.equal(verdict('Rice, salt', { watch: ['Sugar'] }, { nutrition: { saturates: 0, salt: 0 } }), 'UNKNOWN');
    for (const text of ['Agua carbonatada, azúcar, colorante', 'Lait écrémé, crème, sucre', 'चीनी, दूध, मैदा', 'UARE ALLE CAD be KALE', 'price 4.50']) {
        assert.equal(isReadable(text), false, text);
        for (const name of ALLERGENS) assert.notEqual(verdict(text, allergy(name)), 'OK', `${text} / ${name}`);
    }
    assert.equal(verdict('Rice, salt', allergy('Kiwi')), 'UNKNOWN');
});

test('allergen data from the database counts even when the text is silent', () => {
    assert.equal(verdict('Sugar, cocoa', allergy('Dairy'), { allergenTags: ['en:milk'] }), 'AVOID');
    assert.equal(verdict('Sugar, cocoa', allergy('Soy'), { traceTags: ['en:soybeans'] }), 'AVOID');
    assert.equal(verdict('Rice, salt', allergy('Peanuts'), { allergenTags: ['en:nuts'] }), 'AVOID');
});

test('food powders are food, soap is not', () => {
    const powder = fromOpenFoodFacts({ ingredients_text: 'Milk solids', categories_tags: ['en:dairies', 'en:milk-powders'], nutriments: {} });
    assert.equal(evaluate(powder, allergy('Dairy')).status, 'AVOID');
    const soap = evaluate(fromOpenFoodFacts({ ingredients_text: 'Water', categories_tags: ['en:soaps'] }));
    assert.deepEqual([soap.status, soap.isEdible], ['UNKNOWN', false]);
});

test('drinks are judged by the glass', () => {
    const cola = { ingredientsText: 'Carbonated water, sugar, caffeine', isDrink: true, nutrition: { sugars: 10.6, saturates: 0, salt: 0.02 } };
    const result = evaluate(cola);
    assert.equal(result.status, 'LIMIT');
    assert.match(result.reasons[0].detail.en, /26\.5 g in 250 ml/);
    assert.equal(evaluate({ ...cola, ingredientsText: 'Toned milk', nutrition: { sugars: 4.7, saturates: 1, salt: 0.1 } }).status, 'OK');
    const drink = (extra) => fromOpenFoodFacts({ ingredients_text: 'Water, Sugar, Mango Pulp', ...extra }).isDrink;
    assert.equal(drink({ product_name: 'Frooti 125ml', categories_tags: ['en:instant-beverages'] }), true); // real, wrong category
    assert.equal(fromOpenFoodFacts({ product_name: 'Coffee 50g', ingredients_text: 'Coffee, chicory', categories_tags: ['en:beverages', 'en:coffees'] }).isDrink, false);
});

test('additive numbers are read, other numbers are not', () => {
    assert.deepEqual(parseIngredients('Thickeners (508 & 412), Acidity regulator (501(i)), Colour (150d)').codes, ['508', '412', '501', '150d']);
    assert.deepEqual(parseIngredients('INS 330, E-211, E 129').codes, ['330', '211', '129']);
    assert.deepEqual(parseIngredients('Milk 500 ml, caffeine 145 mg, salt 1.5%, vitamin B12, 250 g rice').codes, []);
});

test('children get a warning for caffeine; adults only see the fact', () => {
    assert.equal(verdict('Water, caffeine', { age: 8 }), 'LIMIT');
    assert.equal(verdict('Water, caffeine', { age: 30 }), 'OK');
});

test('old illness profiles keep their protection', () => {
    const sweet = { nutrition: { sugars: 40, saturates: 0, salt: 0 } };
    assert.equal(verdict('Sugar', { conditions: ['Diabetes'] }, sweet), 'AVOID');
    assert.equal(verdict('Rice, potassium chloride (508)', { conditions: ['Kidney Issue'] }), 'LIMIT');
});

test('impossible nutrition numbers are ignored', () => {
    assert.equal(readNutrition({ sugars_100g: 400 }).sugars, null);
    assert.equal(readNutrition({ sugars_100g: 50, carbohydrates_100g: 10 }).sugars, null);
    assert.deepEqual(readNutrition({ sugars_100g: 0, salt_100g: 0, 'saturated-fat_100g': 0 }), { sugars: null, saturates: null, salt: null });
});

test('no wording names an illness as a danger, and every fact has a source', () => {
    const banned = /poison|toxic|deadly|danger|cancer|diabet|kidney|heart/i;
    for (const fact of FACTS) {
        assert.ok(fact.source?.url.startsWith('https://'), fact.id);
        assert.doesNotMatch(fact.title.en + fact.detail.en, banned);
        assert.ok(fact.title.hi && fact.detail.hi, fact.id);
    }
});

test('hostile text cannot slow the server down', () => {
    const started = performance.now();
    for (const text of ['milk ('.repeat(5000), 'may contain '.repeat(3000), '501('.repeat(4000), 'a '.repeat(8000), 'hydrogenated vegetable '.repeat(2000)]) evaluate(food(text), { allergens: ALLERGENS, dietType: 'Jain' });
    assert.ok(performance.now() - started < 3000);
});
