const allergens = require('./allergens');

const MEAT = {
    not: /\b(?:meat|chicken|mutton|fish|egg|biryani)[\s-](?:masala|curry masala)\b|\b(?:microbial|vegetable|vegetarian|non[\s-]animal) rennet\b|\b(?:mock|vegan|plant[\s-]based|soya?) (?:meat|chicken|mutton)\b|\bcoconut meat\b|\bgelatini[sz]ed\b/gi,
    words: /\bchicken\b|\bmutton\b|\blamb\b|\bbeef\b|\bpork\b|\bbacon\b|\bham\b|\bsalami\b|\bpepperoni\b|\bsausages?\b|\bturkey\b|\bduck\b|\bmeat\b|\blard\b|\btallow\b|\bsuet\b|\banimal (?:fat|rennet|origin)\b|\bgelatine?\b|\bcollagen\b|\bisinglass\b|\brennet\b|\bpepsin\b|\bbone (?:char|phosphate|broth)\b|\bcarmine\b|\bcochineal\b|\bcarminic\b|\bblood\b/i,
    codes: ['120', '441', '542', '904a']
};
// Usually plant or lab made in India, but the number alone does not prove it.
const UNCLEAR_CODES = ['422', '430', '431', '432', '433', '434', '435', '436', '470', '471', '472', '472a', '472b', '472c', '472e', '472f', '473', '474', '475', '476', '477', '481', '482', '491', '492', '495', '570', '572', '627', '631', '635', '640', '920', '921', '1101', '1104'];
const UNCLEAR_WORDS = /\bdisodium (?:5'?-?)?(?:inosinate|ribonucleotides?)\b|\bmono-? ?(?:and|&) ?di-?glycerides\b|\bcysteine\b/i;
const VEG_ORIGIN = /\bof (?:vegetable|plant) origin\b|\bvegetable emulsifiers?\b/i;

const HONEY = { words: /\bhoney\b|\bshahad\b|\broyal jelly\b|\bpropolis\b/i };
const INSECT = { words: /\bbees?[\s-]?wax\b|\bshellac\b|\blanolin\b/i, codes: ['901', '904', '913'] };
const ROOTS = { words: /\bonions?\b|\bpyaa?j\b|\bgarlic\b|\blaha?sun\b|\bpotato(?:es)?\b|\baloo\b|\bcarrots?\b|\bgajar\b|\bradish\b|\bmooli\b|\bbeet(?:root)?s?\b(?! sugar)|\bleeks?\b|\bshallots?\b|\bsweet potato|\byams?\b|\btapioca\b|\bsabudana\b|\bcassava\b|\bturnips?\b|\bfresh ginger\b|\bginger (?:paste|puree)\b|\bmushrooms?\b/i, codes: ['162'] };
const MIXED_SPICES = /\bspices?\b|\bcondiments?\b|\bseasonings?\b|\bmasala\b|\b(?:vegetable|savou?ry) (?:powder|extract)\b|\byeast extract\b/i;

const { Eggs, Fish, Shellfish, Dairy } = allergens;
const FLESH = [MEAT, Fish, Shellfish];

// FSSAI counts eggs as non-vegetarian, and honey, beeswax and shellac as vegetarian.
module.exports = {
    Vegetarian: { hi: 'शाकाहारी', forbidden: [...FLESH, Eggs], unclearCodes: UNCLEAR_CODES, unclearWords: [UNCLEAR_WORDS], okTags: ['en:vegetarian', 'en:vegan'] },
    Eggetarian: { hi: 'शाकाहारी + अंडा', forbidden: FLESH, unclearCodes: UNCLEAR_CODES, unclearWords: [UNCLEAR_WORDS], okTags: ['en:vegetarian', 'en:vegan'] },
    Vegan: { hi: 'वीगन', forbidden: [...FLESH, Eggs, Dairy, HONEY, INSECT], unclearCodes: UNCLEAR_CODES, unclearWords: [UNCLEAR_WORDS], okTags: ['en:vegan'] },
    Jain: { hi: 'जैन', forbidden: [...FLESH, Eggs, HONEY, ROOTS], unclearCodes: UNCLEAR_CODES, unclearWords: [UNCLEAR_WORDS, MIXED_SPICES], okTags: ['en:jain'] }
};
module.exports.VEG_ORIGIN = VEG_ORIGIN;
Object.defineProperty(module.exports, 'VEG_ORIGIN', { enumerable: false });
