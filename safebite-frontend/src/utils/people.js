// The English value is what the server stores. The second text is only shown.
export const DIETS = [
    ['No Preference', 'कोई पसंद नहीं'],
    ['Vegetarian', 'शाकाहारी (अंडा नहीं)', 'Vegetarian (no egg)'],
    ['Eggetarian', 'शाकाहारी + अंडा', 'Vegetarian + egg'],
    ['Jain', 'जैन'],
    ['Vegan', 'वीगन']
];
export const WATCH = [
    ['Sugar', 'चीनी'],
    ['Salt', 'नमक'],
    ['Saturated fat', 'सैचुरेटेड फैट'],
    ['Phosphate and potassium additives', 'फॉस्फेट और पोटैशियम एडिटिव']
];
export const ALLERGENS = [
    ['Peanuts', 'मूंगफली'], ['Tree Nuts', 'मेवा'], ['Dairy', 'दूध'], ['Gluten', 'ग्लूटेन'], ['Soy', 'सोया'], ['Eggs', 'अंडा'],
    ['Fish', 'मछली'], ['Shellfish', 'झींगा/केकड़ा'], ['Sesame', 'तिल'], ['Mustard', 'सरसों'], ['Sulphites', 'सल्फाइट']
];
export const AGE_GROUPS = [
    ['adult', '18 साल या ज़्यादा', '18 or older'],
    ['teen', '12 से 17 साल', '12 to 17'],
    ['child', '12 साल से कम', 'Under 12']
];

export const labelOf = (list, value, lang) => {
    const [, hi, en] = list.find(([v]) => v === value) || [value, value];
    return lang === 'hi' ? hi : en || value;
};
