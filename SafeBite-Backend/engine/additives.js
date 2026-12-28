const S = require('./sources');

// Names printed on packs as numbers only
const NAMES = {
    100: 'Turmeric (curcumin)', 101: 'Riboflavin', 102: 'Tartrazine', 104: 'Quinoline yellow', 110: 'Sunset yellow', 120: 'Carmine (from insects)', 122: 'Carmoisine', 124: 'Ponceau 4R', 127: 'Erythrosine', 129: 'Allura red', 132: 'Indigo carmine', 133: 'Brilliant blue', 140: 'Chlorophyll', 141: 'Copper chlorophyll', 143: 'Fast green',
    '150a': 'Plain caramel colour', '150b': 'Caramel colour', '150c': 'Ammonia caramel colour', '150d': 'Sulphite ammonia caramel colour', 153: 'Vegetable carbon', '160a': 'Carotenes', '160b': 'Annatto', '160c': 'Paprika extract', 162: 'Beetroot red', 163: 'Anthocyanins', 170: 'Calcium carbonate', 171: 'Titanium dioxide', 172: 'Iron oxides',
    200: 'Sorbic acid', 202: 'Potassium sorbate', 210: 'Benzoic acid', 211: 'Sodium benzoate', 212: 'Potassium benzoate', 220: 'Sulphur dioxide', 221: 'Sodium sulphite', 223: 'Sodium metabisulphite', 224: 'Potassium metabisulphite', 234: 'Nisin', 249: 'Potassium nitrite', 250: 'Sodium nitrite', 251: 'Sodium nitrate', 252: 'Potassium nitrate', 260: 'Acetic acid', 262: 'Sodium acetate', 270: 'Lactic acid', 281: 'Sodium propionate', 282: 'Calcium propionate', 290: 'Carbon dioxide', 296: 'Malic acid',
    300: 'Vitamin C', 301: 'Sodium ascorbate', 304: 'Ascorbyl palmitate', 306: 'Vitamin E', 307: 'Vitamin E (tocopherol)', 319: 'TBHQ', 320: 'BHA', 321: 'BHT', 322: 'Lecithin', 325: 'Sodium lactate', 326: 'Potassium lactate', 327: 'Calcium lactate', 330: 'Citric acid', 331: 'Sodium citrates', 332: 'Potassium citrates', 333: 'Calcium citrates', 334: 'Tartaric acid', 336: 'Potassium tartrates', 338: 'Phosphoric acid', 339: 'Sodium phosphates', 340: 'Potassium phosphates', 341: 'Calcium phosphates', 343: 'Magnesium phosphates', 385: 'Calcium disodium EDTA',
    401: 'Sodium alginate', 406: 'Agar', 407: 'Carrageenan', 410: 'Locust bean gum', 412: 'Guar gum', 414: 'Acacia gum', 415: 'Xanthan gum', 418: 'Gellan gum', 420: 'Sorbitol', 421: 'Mannitol', 422: 'Glycerol', 440: 'Pectin', 441: 'Gelatin (from animals)', 442: 'Ammonium phosphatides', 450: 'Diphosphates', 451: 'Triphosphates', 452: 'Polyphosphates', 460: 'Cellulose', 461: 'Methyl cellulose', 466: 'Cellulose gum', 470: 'Fatty acid salts', 471: 'Mono- and diglycerides', 472: 'Fatty acid esters', '472e': 'DATEM', 475: 'Polyglycerol esters', 476: 'PGPR', 477: 'Propylene glycol esters', 481: 'Sodium stearoyl lactylate', 482: 'Calcium stearoyl lactylate', 491: 'Sorbitan monostearate', 492: 'Sorbitan tristearate',
    500: 'Sodium carbonates (baking soda)', 501: 'Potassium carbonates', 503: 'Ammonium carbonates', 504: 'Magnesium carbonate', 507: 'Hydrochloric acid', 508: 'Potassium chloride', 509: 'Calcium chloride', 516: 'Calcium sulphate', 535: 'Sodium ferrocyanide', 536: 'Potassium ferrocyanide', 541: 'Sodium aluminium phosphate', 542: 'Bone phosphate (from animals)', 551: 'Silicon dioxide', 552: 'Calcium silicate', 553: 'Magnesium silicate / talc', 575: 'Glucono delta-lactone',
    620: 'Glutamic acid', 621: 'MSG', 627: 'Disodium guanylate', 631: 'Disodium inosinate', 635: "Disodium 5'-ribonucleotides", 640: 'Glycine', 901: 'Beeswax', 903: 'Carnauba wax', 904: 'Shellac', 920: 'L-cysteine', 924: 'Potassium bromate', '924a': 'Potassium bromate',
    950: 'Acesulfame potassium', 951: 'Aspartame', 952: 'Cyclamates', 953: 'Isomalt', 954: 'Saccharin', 955: 'Sucralose', 960: 'Steviol glycosides (stevia)', 961: 'Neotame', 962: 'Aspartame-acesulfame salt', 965: 'Maltitol', 966: 'Lactitol', 967: 'Xylitol', 968: 'Erythritol',
    1100: 'Amylase', 1101: 'Protease', 1102: 'Glucose oxidase', 1104: 'Lipase', 1105: 'Lysozyme (from egg)', 1200: 'Polydextrose', 1400: 'Dextrins', 1412: 'Distarch phosphate', 1414: 'Modified starch', 1420: 'Modified starch', 1422: 'Modified starch', 1442: 'Modified starch', 1450: 'Modified starch', 1518: 'Triacetin', 1520: 'Propylene glycol'
};

// Facts that a user may want to act on. level: 'avoid', 'limit' or 'info' (does not change the verdict).
// child: true means the fact is about children.
const FACTS = [
    { id: 'bromate', level: 'avoid', codes: ['924', '924a'], words: /\bpotassium bromate\b/i,
        title: { en: 'Potassium bromate', hi: 'पोटैशियम ब्रोमेट' },
        detail: { en: 'Not permitted as a food additive in India.', hi: 'भारत में खाने में इसकी अनुमति नहीं है।' }, source: S.PARLIAMENT_BROMATE },
    { id: 'pho', level: 'limit', codes: [], words: /\bpartially hydrogenated\b|\bvanaspati\b|\bhydrogenated (?:vegetable |palm |edible )*(?:oil|fat)s?\b/i,
        title: { en: 'Hydrogenated fat', hi: 'हाइड्रोजनेटेड वसा' },
        detail: { en: 'Can contain trans fat. WHO advises removing industrial trans fat from food.', hi: 'इसमें ट्रांस फैट हो सकता है। WHO इसे खाने से हटाने की सलाह देता है।' }, source: S.WHO_TRANS_FAT },
    { id: 'colours', level: 'info', child: true, codes: ['102', '104', '110', '122', '124', '129'], words: /\btartrazine\b|\bsunset yellow\b|\bcarmoisine\b|\bponceau\b|\ballura red\b|\bquinoline yellow\b/i,
        title: { en: 'Synthetic colour', hi: 'कृत्रिम रंग' },
        detail: { en: 'Foods with this colour need a label in the EU about activity and attention in children. EFSA found the evidence limited.', hi: 'यूरोप में इस रंग वाले खाने पर बच्चों के ध्यान से जुड़ा लेबल ज़रूरी है। EFSA के अनुसार सबूत सीमित हैं।' }, source: S.EFSA_COLOURS },
    { id: 'child-sweetener', level: 'info', child: true, codes: ['950', '954', '962'], words: /\bacesulfame\b|\bsaccharin/i,
        title: { en: 'Sweetener not advised for children', hi: 'यह स्वीटनर बच्चों के लिए नहीं' },
        detail: { en: 'FSSAI requires a "Not recommended for children" statement for this sweetener.', hi: 'FSSAI के अनुसार इस पर "बच्चों के लिए अनुशंसित नहीं" लिखना ज़रूरी है।' }, source: S.FSSAI_LABEL },
    { id: 'aspartame', level: 'info', codes: ['951', '962'], words: /\baspartame\b/i,
        title: { en: 'Aspartame', hi: 'एस्पार्टेम' },
        detail: { en: 'Not for people with phenylketonuria (PKU). In 2023 WHO kept the daily limit at 40 mg per kg of body weight.', hi: 'PKU वाले लोगों के लिए नहीं। 2023 में WHO ने रोज़ की सीमा 40 mg प्रति किलो वज़न ही रखी।' }, source: S.WHO_ASPARTAME },
    { id: 'sweetener', level: 'info', codes: ['952', '955', '960', '961'], words: /\bsucralose\b|\bstevi(?:a|ol)\b|\bneotame\b|\bcyclamate/i,
        title: { en: 'Non-sugar sweetener', hi: 'बिना चीनी वाला स्वीटनर' },
        detail: { en: 'WHO advises against using these for weight control.', hi: 'WHO वज़न घटाने के लिए इनके इस्तेमाल की सलाह नहीं देता।' }, source: S.WHO_SWEETENERS },
    { id: 'caffeine', level: 'info', child: true, codes: [], words: /\bcaffeine\b|\bcoffee\b|\bguarana\b/i,
        title: { en: 'Contains caffeine', hi: 'कैफीन है' },
        detail: { en: 'Children are more sensitive to caffeine than adults.', hi: 'बच्चों पर कैफीन का असर बड़ों से ज़्यादा होता है।' }, source: S.EFSA_CAFFEINE },
    { id: 'msg', level: 'info', codes: ['621'], words: /\bmonosodium glutamate\b|\bmsg\b|\bajinomoto\b/i,
        title: { en: 'Added MSG', hi: 'MSG मिलाया गया है' },
        detail: { en: 'FSSAI label rule: not recommended for babies below 12 months and pregnant women.', hi: 'FSSAI नियम: 12 महीने से छोटे बच्चों और गर्भवती महिलाओं के लिए अनुशंसित नहीं।' }, source: S.FSSAI_LABEL },
    { id: 'nitrite', level: 'info', codes: ['249', '250', '251', '252'], words: /\bsodium nitrite\b|\b(?:sodium|potassium) nitrate\b/i,
        title: { en: 'Nitrite or nitrate preservative', hi: 'नाइट्राइट प्रिज़र्वेटिव' },
        detail: { en: 'Used mostly in processed meat. EFSA set safe daily limits; children who eat a lot of it can go over them.', hi: 'ज़्यादातर प्रोसेस्ड मीट में होता है। EFSA ने इसकी सुरक्षित सीमा तय की है।' }, source: S.EFSA_NITRITES },
    { id: 'e171', level: 'info', codes: ['171'], words: /\btitanium dioxide\b/i,
        title: { en: 'Titanium dioxide', hi: 'टाइटेनियम डाइऑक्साइड' },
        detail: { en: 'EFSA said in 2021 that it can no longer be considered safe as a food additive.', hi: 'EFSA ने 2021 में कहा कि इसे खाने में सुरक्षित नहीं माना जा सकता।' }, source: S.EFSA_E171 }
];

const nameOf = (code) => NAMES[code] || NAMES[code.replace(/[a-f]$/, '')] || null;

module.exports = { NAMES, FACTS, nameOf };
