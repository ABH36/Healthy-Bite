const fs = require('fs');
const zlib = require('zlib');
const readline = require('readline');
const { pipeline } = require('stream');
const axios = require('axios');
const Product = require('../models/Product');
const { fromOpenFoodFacts } = require('../engine/fromOpenFoodFacts');
const { parseIngredients, isReadable } = require('../engine/parse');
const { toRecord } = require('./productService');
const openFoodFacts = require('../config/openFoodFacts');
const { isBarcode } = require('../utils/barcode');

// Open Food Facts asks for this nightly file, not its search, when an app needs many products
const EXPORT_URL = 'https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz';
const BATCH = 500;
const NUTRIMENTS = ['energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g', 'sugars_100g', 'salt_100g'];
const NEEDED = ['code', 'product_name', 'quantity', 'brands', 'image_url', 'ingredients_text', 'allergens', 'traces_tags', 'labels_tags', 'categories_tags', 'countries_tags', ...NUTRIMENTS];

const list = (value) => (value ? value.split(',') : []);

// The same shape as an answer of the Open Food Facts product API
const toApiShape = (row) => ({
    code: row.code,
    product_name: row.product_name,
    quantity: row.quantity,
    brands: row.brands,
    image_url: row.image_url,
    ingredients_text: row.ingredients_text,
    allergens_tags: list(row.allergens),
    traces_tags: list(row.traces_tags),
    labels_tags: list(row.labels_tags),
    categories_tags: list(row.categories_tags),
    nutriments: Object.fromEntries(NUTRIMENTS.filter(key => row[key] !== '').map(key => [key, row[key]]))
});

// Reads the world file as it arrives and keeps only products sold in India, one per line.
// The first line is the time of the export. The file appears only when everything has arrived.
const download = async (file, { log = console.log } = {}) => {
    const { data, headers } = await axios.get(EXPORT_URL, {
        responseType: 'stream', timeout: 60000, headers: openFoodFacts.headers()
    });
    let failure;
    const text = pipeline(data, zlib.createGunzip(), (err) => { failure = err; });
    const part = `${file}.part`;
    const out = fs.createWriteStream(part);
    out.write(`${JSON.stringify({ savedAt: new Date(headers['last-modified'] || Date.now()) })}\n`);

    let columns;
    let total = 0;
    let kept = 0;
    try {
        // A name with a rare line separator breaks its row. Such a row is skipped below.
        for await (const line of readline.createInterface({ input: text, crlfDelay: Infinity })) {
            const cells = line.split('\t');
            if (!columns) {
                columns = cells;
                const missing = NEEDED.filter(name => !columns.includes(name));
                if (missing.length > 0) throw new Error(`The export changed. Missing: ${missing.join(', ')}`);
                continue;
            }
            if (++total % 500000 === 0) log(`${total} products read, ${kept} from India`);
            if (cells.length !== columns.length) continue;
            const row = Object.fromEntries(NEEDED.map(name => [name, cells[columns.indexOf(name)]]));
            if (!list(row.countries_tags).includes('en:india')) continue;
            kept++;
            out.write(`${JSON.stringify(toApiShape(row))}\n`);
        }
    } finally {
        await new Promise(resolve => out.end(resolve));
    }
    if (failure) throw failure;
    if (kept === 0) throw new Error('No products from India found.');
    fs.renameSync(part, file);
    log(`${total} products read, ${kept} from India`);
};

const readLines = (file) => readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });

// Allergen tags and English texts from scripts/indiaDetails.py
const readDetails = async (file) => {
    const details = new Map();
    if (!file || !fs.existsSync(file)) return details;
    for await (const line of readLines(file)) {
        const { code, allergens_tags: allergens, traces_tags: traces, texts } = JSON.parse(line);
        details.set(code, { allergens: allergens || [], traces: traces || [], english: texts?.find(x => x.lang === 'en')?.text || '' });
    }
    return details;
};

const addDetails = (raw, extra) => ({
    ...raw,
    allergens_tags: [...new Set([...raw.allergens_tags || [], ...extra.allergens])],
    traces_tags: [...new Set([...raw.traces_tags || [], ...extra.traces])],
    ingredients_text_en: extra.english
});

// Adds the downloaded products, as partial ones when their details are missing. Only an older partial copy is ever replaced:
// anything that was scanned or corrected by hand is more complete than this.
// Products without a readable English ingredient list are left out: a scan asks for those live,
// and the live answer can contain a translation.
const load = async (file, { dryRun = false, detailsFile } = {}) => {
    const details = await readDetails(detailsFile);
    const result = { added: 0, updated: 0, kept: 0, skipped: 0 };
    const seen = new Set();
    let records = new Map();

    const flush = async () => {
        const existing = await Product.find({ barcode: { $in: [...records.keys()] } }).select('barcode partial checkedAt').lean();
        for (const { barcode, partial, checkedAt } of existing) {
            const record = records.get(barcode);
            if (partial && (checkedAt < record.checkedAt || !record.partial)) result.updated++;
            else { records.delete(barcode); result.kept++; }
        }
        result.added += records.size - existing.filter(p => records.has(p.barcode)).length;
        if (!dryRun && records.size > 0) {
            await Product.bulkWrite([...records].map(([barcode, record]) => ({
                updateOne: { filter: { barcode }, update: { $set: record }, upsert: true }
            })), { ordered: false });
        }
        records = new Map();
    };

    let checkedAt;
    for await (const line of readLines(file)) {
        const listed = JSON.parse(line);
        if (!checkedAt) { checkedAt = new Date(listed.savedAt); continue; }
        const extra = details.get(listed.code);
        const raw = extra ? addDetails(listed, extra) : listed;
        const facts = fromOpenFoodFacts(raw);
        if (!isBarcode(raw.code) || seen.has(raw.code) || !raw.product_name || !isReadable(parseIngredients(facts.ingredientsText).main)) {
            result.skipped++;
            continue;
        }
        seen.add(raw.code);
        records.set(raw.code, { ...toRecord(facts, 'openfoodfacts', checkedAt), partial: !extra });
        if (records.size === BATCH) await flush();
    }
    await flush();
    return result;
};

module.exports = { download, load };
