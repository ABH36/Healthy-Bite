// Turns the ingredient text printed on a pack into clean, matchable pieces.

const decode = (text) => text
    .replace(/&quot;/gi, '"').replace(/&amp;/gi, '&').replace(/&#39;|&apos;/gi, "'")
    .replace(/[\u2018\u2019]/g, "'").replace(/_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// "Contains no nuts" and "free from milk" are not ingredients. Only the words up to the next
// punctuation are dropped: "free from trans fat, milk solids" must keep the milk.
const NEGATED = /\b(?:contains no|does not contain|do not contain|free from|free of|no added|without(?: any)?)\b[^.,;:()[\]]*/gi;

// "May contain ..." or "made in a facility that also handles ...", up to the end of the sentence.
const TRACES = new RegExp([
    /\bmay\s+(?:also\s+)?contains?\b[^.;]*/,
    /\btraces?\s+of\b[^.;]*/,
    /\b(?:made|manufactured|produced|processed|packed|prepared)\s+(?:in|on)\s+(?:a|an|the|same|shared)\b[^.;]*?\b(?:process|handle|use|contain|pack|manufactur|produc)\w*[^.;]*/
].map(r => r.source).join('|'), 'gi');

const CLASS_WORDS = /\b(?:acidity|acidifier|acid|regulators?|raising|leavening|agents?|thickeners?|stabili[sz]ers?|emul\w+|preservatives?|colou?rs?|colou?ring|antioxidants?|anti-?oxidants?|sweeteners?|flavou?r enhancers?|humectants?|anti-?caking|sequestrants?|sequesterants?|conditioners?|gelling|glazing|improvers?|firming|bulking|foaming|ins|e)\b/i;
const CODE = /(?<![\d.])(\d{3,4})\s?([a-f])?(?:\s?\(([ivx]+)\))?(?![\d.]*\s?(?:%|g\b|mg|ml|kcal|kj|ppm))/gi;

// INS numbers used in food run from 100 to 1525
const isInsNumber = (n) => (n >= 100 && n <= 999) || (n >= 1000 && n <= 1525);

const readCodes = (piece, inAdditiveGroup) => {
    const onlyCodes = /^(?:ins|e)?[\s\-.]*\d{3,4}[a-f]?(?:\s?\([ivx]+\))?$/i;
    const found = [];
    for (const [match, number, letter, , offset] of piece.matchAll(CODE).map(m => [m[0], m[1], m[2], m[3], m.index])) {
        const before = piece.slice(0, offset);
        const marked = /(?:\bins|\be)[\s\-.]*$/i.test(before) || CLASS_WORDS.test(before);
        const wholePiece = piece.split(/\s*(?:&|\+|\/|\band\b)\s*/i).some(part => onlyCodes.test(part.trim()) && part.includes(match.trim()));
        if (isInsNumber(Number(number)) && (marked || wholePiece || inAdditiveGroup)) {
            found.push(number + (letter || '').toLowerCase());
        }
    }
    return found;
};

// Brackets hold sub-ingredients. Sub-class marks such as 501(i) are kept with their number.
const flatten = (text) => text
    .replace(/(\d{3,4}[a-f]?)\s?\)?\s?\((i{1,3}|iv|v|vi{0,3})\)/gi, '$1($2)')
    .replace(/\((?!(?:i{1,3}|iv|v|vi{0,3})\))/gi, ',')
    .replace(/[[\]{}]/g, ',')
    .replace(/(?<!\([ivx]{1,4})\)/gi, ',');

const cleanPiece = (piece) => piece
    .replace(/^\s*(?:ingredients?|contains?|allergen (?:information|advice|declaration)|[a-z ]*tastemaker"?)\s*[:-]\s*/i, '')
    .replace(/\(?\d+(?:\.\d+)?\s?%\)?/g, '')
    .replace(/^[\s"'*#.:-]+|[\s"'*#.:-]+$/g, '')
    .trim();

const MAX_LENGTH = 6000;

const parseIngredients = (rawText) => {
    const text = decode(String(rawText || '').slice(0, MAX_LENGTH));
    const traces = (text.match(TRACES) || []).join('. ');
    const main = text.replace(TRACES, ' ').replace(NEGATED, ' ');

    const items = [];
    const codes = new Set();
    let inAdditiveGroup = false;
    for (const rough of flatten(main).split(/[,;\u2022\n]|\.(?!\d)/)) {
        const name = cleanPiece(rough);
        if (!name) continue;
        const found = readCodes(name, false);
        const hasLetters = /[a-z]{3,}/i.test(name.replace(/\b(?:ins|and)\b/gi, ''));
        if (hasLetters) inAdditiveGroup = CLASS_WORDS.test(name);
        else if (inAdditiveGroup && found.length === 0) found.push(...readCodes(name, true));
        found.forEach(code => codes.add(code));
        if (name.length > 1) items.push(name);
    }
    return { text, main, items, traces, codes: [...codes] };
};

// Our word lists are English (plus common Hindi food words in Latin letters). For any other
// language "nothing found" means nothing, so the caller must not call the product OK.
const ENGLISH = /\b(?:water|sugar|salt|flour|milk|oil|powder|starch|solids|extract|flavou?rs?|flavou?ring|acid|wheat|rice|corn|maize|spices|vegetable|edible|juice|syrup|butter|seeds?|leaves|natural|and|of|contains|cocoa|fruit|potato|oats|dal|gram|tea|coffee|nuts?|almonds?|peanuts?|honey|egg|colou?rs?)\b/gi;
const OTHER_LANGUAGE = /\b(?:lait|sucre|huile|farine|sel|eau|bl[eé]|az[uú]car|agua|leche|harina|aceite|sal|zucker|wasser|milch|mehl|zucchero|latte|farina|acqua|melk|suiker|zout|zouten|water,\s*suiker|et|avec|y|con|contiene|und|mit|voda|sastojci|leite|a[cç][uú]car)\b/gi;

const isReadable = (text) => {
    const value = String(text || '');
    const letters = value.match(/\p{L}/gu)?.length || 0;
    if (letters < 3) return false;
    const latin = value.match(/[a-z]/gi)?.length || 0;
    if (latin / letters < 0.85) return false;
    const other = new Set((value.toLowerCase().match(OTHER_LANGUAGE) || [])).size;
    const english = new Set((value.toLowerCase().match(ENGLISH) || [])).size;
    // No known food word at all means a bad photo scan or an unknown language
    return english > 0 && english > other * 2;
};

module.exports = { parseIngredients, isReadable };
