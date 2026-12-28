const { NAMES, FACTS } = require('./additives');

const baseCode = (code) => code.replace(/[a-f]$/, '');

// One entry per additive number, plus facts that have no number (such as hydrogenated fat)
const guide = [
    ...FACTS.filter(f => f.codes.length === 0).map(f => ({ code: null, name: f.title.en, nameHi: f.title.hi, detail: f.detail, source: f.source })),
    ...Object.entries(NAMES).map(([code, name]) => {
        const fact = FACTS.find(f => f.codes.includes(code) || f.codes.includes(baseCode(code)));
        return { code, name, ...(fact && { detail: fact.detail, source: fact.source }) };
    })
];

module.exports = { guide };
