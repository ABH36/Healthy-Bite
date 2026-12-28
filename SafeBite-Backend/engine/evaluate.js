const { parseIngredients, isReadable } = require('./parse');
const allergens = require('./allergens');
const diets = require('./diets');
const { FACTS, nameOf } = require('./additives');
const { readNutrients, LABELS, GLASS_ML, SOURCE } = require('./nutrients');
const { FSSAI_LABEL } = require('./sources');

const ENGINE_VERSION = 2;

const WATCH = ['Sugar', 'Salt', 'Saturated fat', 'Phosphate and potassium additives'];
const WATCH_NUTRIENT = { Sugar: 'sugars', Salt: 'salt', 'Saturated fat': 'saturates' };
const MINERAL_CODES = ['326', '332', '336', '338', '339', '340', '341', '343', '450', '451', '452', '501', '508', '541', '1412', '1414', '1442'];
// Older profiles stored illnesses. They are read as the matching limits so nobody loses protection.
const OLD_CONDITIONS = {
    Diabetes: ['Sugar'],
    Hypertension: ['Salt'],
    'Heart Disease': ['Saturated fat', 'Salt'],
    'High Cholesterol': ['Saturated fat'],
    'Kidney Issue': ['Salt', 'Phosphate and potassium additives']
};

const watchList = (profile) => [...new Set([
    ...(profile?.watch || []),
    ...(profile?.conditions || []).flatMap(c => OLD_CONDITIONS[c] || [])
])];

const baseCode = (code) => code.replace(/[a-f]$/, '');
const hasCode = (label, codes = []) => label.codes.find(c => codes.includes(c) || codes.includes(baseCode(c)));
const describeCode = (code) => (nameOf(code) ? `${nameOf(code)} (INS ${code})` : `INS ${code}`);

// Finds the ingredient that matches a rule, or null
const findMatch = (rule, items, codesHolder) => {
    for (const item of items) {
        const text = rule.not ? item.replace(rule.not, ' ') : item;
        if (rule.words?.test(text)) return item;
    }
    const code = codesHolder && hasCode(codesHolder, rule.codes);
    return code ? describeCode(code) : null;
};

const checkAllergen = (name, rule, product, label) => {
    const generic = rule.generic;
    const traceText = [label.traces];
    const found = findMatch(rule, label.items, label);
    if (found) return { result: 'found', by: found };
    if (generic && findMatch(generic, label.items)) return { result: 'generic', by: findMatch(generic, label.items) };
    // The database tag "nuts" can be a pack that only said "Nut". Named tree nuts explain it; otherwise it may be peanut.
    if (generic?.tag && product.allergenTags?.includes(generic.tag) && !findMatch(allergens['Tree Nuts'], label.items)) return { result: 'generic', by: 'Nut' };
    if (product.allergenTags?.some(tag => rule.tags.includes(tag))) return { result: 'found', by: name };
    if (findMatch(rule, traceText) || (generic && findMatch(generic, traceText)) || product.traceTags?.some(tag => rule.tags.includes(tag))) {
        return { result: 'traces' };
    }
    const unclear = label.items.find(item => rule.maybe?.test(item) && !rule.maybeNot?.test(item));
    const unclearCode = !rule.maybeNot?.test(label.main) && hasCode(label, rule.maybeCodes);
    if (unclear || unclearCode) return { result: 'unclear', by: unclear || describeCode(unclearCode) };
    return { result: 'clear' };
};

const checkDiet = (rule, product, label) => {
    for (const forbidden of rule.forbidden) {
        const found = findMatch(forbidden, label.items, label);
        if (found) return { result: 'found', by: found };
    }
    if (product.labelTags?.some(tag => rule.okTags.includes(tag))) return { result: 'clear' };
    const word = label.items.find(item => rule.unclearWords.some(w => w.test(item)));
    if (word) return { result: 'unclear', by: word };
    // "Emulsifier of vegetable origin (INS 472e)" answers the question for emulsifiers
    const vegOrigin = diets.VEG_ORIGIN.test(label.main);
    const code = label.codes.find(c => (rule.unclearCodes.includes(c) || rule.unclearCodes.includes(baseCode(c))) && !(vegOrigin && /^4/.test(c)));
    return code ? { result: 'unclear', by: describeCode(code) } : { result: 'clear' };
};

const text = (en, hi) => ({ en, hi });

const evaluate = (product, profile = null) => {
    const label = parseIngredients(product.ingredientsText);
    const hasList = label.items.length > 0 && isReadable(label.main);
    const reasons = [];
    const add = (level, code, title, detail, source) => reasons.push({ level, code, title, detail, ...(source && { source }) });

    const base = { engineVersion: ENGINE_VERSION, isEdible: !product.nonFood, additives: label.codes.map(code => ({ code, name: nameOf(code) })) };
    if (product.nonFood) {
        add('check', 'not-food', text('This is not food', 'यह खाने की चीज़ नहीं है'), text('We only check food.', 'हम सिर्फ़ खाने की जांच करते हैं।'));
        return { ...base, status: 'UNKNOWN', reasons, nutrients: [], vegetarian: 'unknown' };
    }

    // 1. Personal allergies
    for (const name of profile?.allergens || []) {
        const rule = allergens[name];
        if (!rule) {
            add('check', 'allergen-unsupported', text(`We cannot check ${name}`, `हम ${name} की जांच नहीं कर सकते`), text('Please read the pack.', 'कृपया पैकेट पढ़ें।'));
            continue;
        }
        const { result, by } = checkAllergen(name, rule, product, label);
        if (result === 'found') add('avoid', 'allergen', text(`Contains ${name}`, `इसमें ${rule.hi} है`), text(`Found: ${by}`, `मिला: ${by}`), FSSAI_LABEL);
        else if (result === 'generic') add('avoid', 'allergen', text(`May contain ${name}`, `इसमें ${rule.hi} हो सकता है`), text(`The pack says "${by}". In India "Nut" can mean peanuts or tree nuts.`, `पैकेट पर "${by}" लिखा है। भारत में "Nut" का मतलब मूंगफली या मेवा दोनों हो सकता है।`), FSSAI_LABEL);
        else if (result === 'traces') add('avoid', 'allergen-traces', text(`May contain traces of ${name}`, `${rule.hi} के अंश हो सकते हैं`), text('The pack warns about this allergen.', 'पैकेट पर इसकी चेतावनी है।'), FSSAI_LABEL);
        else if (!hasList) add('check', 'allergen-no-list', text(`We cannot check ${name}`, `${rule.hi} की जांच नहीं हो सकी`), text('We do not have a readable ingredient list. Please read the pack.', 'हमारे पास सामग्री की साफ़ सूची नहीं है। कृपया पैकेट पढ़ें।'));
        else if (result === 'unclear') add('check', 'allergen-unclear', text(`${name}: not clear`, `${rule.hi}: साफ़ नहीं है`), text(`"${by}" can come from it. Please check the pack.`, `"${by}" इससे बना हो सकता है। कृपया पैकेट देखें।`));
        else if (product.partial) add('check', 'allergen-partial', text(`${name}: not confirmed`, `${rule.hi}: पक्का नहीं`), product.source === 'label'
            ? text('It is not in the text from your pack, but a photo can miss a word. Please read the pack.', 'आपके पैकेट से लिए गए टेक्स्ट में नहीं है, पर फ़ोटो में कोई शब्द छूट सकता है। कृपया पैकेट पढ़ें।')
            : text('It is not in the listed ingredients, but our allergy data for this product is incomplete. Please read the pack.', 'लिखी गई सामग्री में नहीं है, पर इस प्रोडक्ट की एलर्जी की जानकारी अधूरी है। कृपया पैकेट पढ़ें।'));
        else add('good', 'allergen-clear', text(`No ${name} in the listed ingredients`, `सूची में ${rule.hi} नहीं मिला`), text('Recipes change. Always check the pack.', 'रेसिपी बदल सकती है। हमेशा पैकेट देखें।'));
    }

    // 2. Diet
    const diet = diets[profile?.dietType];
    if (diet) {
        const name = profile.dietType;
        const { result, by } = checkDiet(diet, product, label);
        if (result === 'found') add('avoid', 'diet', text(`Not ${name}`, `${diet.hi} नहीं है`), text(`Found: ${by}`, `मिला: ${by}`));
        else if (!hasList) add('check', 'diet-no-list', text(`We cannot confirm it is ${name}`, `${diet.hi} है या नहीं, पता नहीं चला`), text('We do not have a readable ingredient list.', 'हमारे पास सामग्री की साफ़ सूची नहीं है।'));
        else if (result === 'unclear') {
            const green = name === 'Vegetarian' || name === 'Eggetarian';
            add('check', 'diet-unclear', text(`${name}: not confirmed`, `${diet.hi}: पक्का नहीं`),
                green ? text(`The source of ${by} is not stated. Look for the green dot on the pack.`, `${by} किससे बना है, यह नहीं लिखा। पैकेट पर हरा निशान देखें।`)
                    : text(`The pack does not say what is in ${by}.`, `${by} में क्या है, यह पैकेट पर नहीं लिखा।`));
        } else add('good', 'diet-clear', text(`Nothing listed goes against ${name}`, `सूची में ${diet.hi} के ख़िलाफ़ कुछ नहीं`), text('Based on the listed ingredients.', 'लिखी गई सामग्री के आधार पर।'));
    }

    // 3. Sugar, saturated fat, salt
    const watch = watchList(profile);
    const nutrients = readNutrients(product.nutrition, product.isDrink);
    for (const { key, amount, perGlass, level } of nutrients) {
        const watched = Object.keys(WATCH_NUTRIENT).some(w => WATCH_NUTRIENT[w] === key && watch.includes(w));
        const { en, hi } = LABELS[key];
        const [shown, per] = product.isDrink ? [perGlass, `${GLASS_ML} ml`] : [amount, '100 g'];
        const detail = text(`About ${shown} g in ${per}${watched ? '. You chose to watch this.' : ''}`, `${per} में लगभग ${shown} g${watched ? '। आपने इस पर नज़र रखना चुना है।' : ''}`);
        if (level === 'high') add(watched ? 'avoid' : 'limit', `high-${key}`, text(`High ${en}`, `${hi} ज़्यादा`), detail, SOURCE);
        else if (level === 'medium' && watched) add('limit', `medium-${key}`, text(`Medium ${en}`, `${hi} मध्यम`), detail, SOURCE);
        else if (level === 'unknown' && watched) add('check', `unknown-${key}`, text(`Amount of ${en} not known`, `${hi} की मात्रा पता नहीं`), text('Please read the nutrition table on the pack.', 'कृपया पैकेट पर पोषण तालिका देखें।'));
    }
    const sugarUnknown = nutrients.some(n => n.key === 'sugars' && n.level === 'unknown');
    const mainSugar = label.items.slice(0, 3).find(i => /\b(?:sugar|jaggery|glucose|fructose|invert syrup|corn syrup|honey)\b/i.test(i) && !/\bsugar[\s-]?free\b/i.test(i));
    if (sugarUnknown && mainSugar) add('limit', 'main-sugar', text('Sugar is a main ingredient', 'चीनी मुख्य सामग्री है'), text(`"${mainSugar}" is among the first three ingredients.`, `"${mainSugar}" पहली तीन सामग्रियों में है।`));

    const mineral = watch.includes('Phosphate and potassium additives') && label.codes.filter(c => MINERAL_CODES.includes(c) || MINERAL_CODES.includes(baseCode(c)));
    if (mineral?.length) add('limit', 'minerals', text('Phosphate or potassium additives', 'फॉस्फेट या पोटैशियम एडिटिव'), text(mineral.map(describeCode).join(', '), mineral.map(describeCode).join(', ')));
    else if (mineral && !hasList) add('check', 'minerals-no-list', text('Additives not known', 'एडिटिव पता नहीं'), text('We do not have a readable ingredient list.', 'हमारे पास सामग्री की साफ़ सूची नहीं है।'));

    // 4. Facts about additives
    const isChild = profile?.ageGroup ? profile.ageGroup === 'child' : profile?.age > 0 && profile.age < 12;
    for (const fact of FACTS) {
        const by = findMatch(fact, label.items, label);
        if (!by) continue;
        const level = fact.child && isChild && fact.level === 'info' ? 'limit' : fact.level;
        reasons.push({ level, code: fact.id, title: fact.title, detail: text(`${fact.detail.en} (${by})`, `${fact.detail.hi} (${by})`), source: fact.source, ...(fact.child && { child: true }) });
    }

    // 5. Verdict. A personal question we could not answer outranks a general "limit".
    const has = (level) => reasons.some(r => r.level === level);
    const missing = !hasList || nutrients.some(n => n.level === 'unknown');
    let status = 'OK';
    if (has('avoid')) status = 'AVOID';
    else if (has('check')) status = 'UNKNOWN';
    else if (has('limit')) status = 'LIMIT';
    else if (missing && !product.isWater) {
        status = 'UNKNOWN';
        add('check', 'missing-data', text('Not enough data', 'पूरी जानकारी नहीं है'),
            hasList ? text('The nutrition values are missing.', 'पोषण की जानकारी नहीं है।') : text('A readable ingredient list is missing.', 'सामग्री की साफ़ सूची नहीं है।'));
    }

    const order = ['avoid', 'check', 'limit', 'info', 'good'];
    reasons.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));

    const veg = checkDiet(diets.Vegetarian, product, label);
    const vegetarian = veg.result === 'found' ? 'no' : hasList && veg.result === 'clear' ? 'yes' : 'unknown';
    return { ...base, status, reasons, nutrients, vegetarian };
};

module.exports = {
    evaluate, watchList, ENGINE_VERSION, WATCH,
    ALLERGENS: Object.keys(allergens), DIETS: ['No Preference', ...Object.keys(diets)]
};
