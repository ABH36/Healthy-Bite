const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { Readable } = require('node:stream');
const axios = require('axios');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Product = require('../models/productModel');
const { download, load } = require('../services/indiaImport');
const { findProduct, findAlternatives, present } = require('../services/productService');

const COLUMNS = ['code', 'url', 'product_name', 'quantity', 'brands', 'image_url', 'ingredients_text', 'allergens', 'traces_tags', 'labels_tags', 'categories_tags', 'countries_tags', 'energy-kcal_100g', 'fat_100g', 'saturated-fat_100g', 'carbohydrates_100g', 'sugars_100g', 'salt_100g'];
const chips = (code, extra) => ({ code, product_name: 'Chips', ingredients_text: 'Potato, palm oil, salt', nutriments: { sugars_100g: '1', 'saturated-fat_100g': '14', salt_100g: '1.6' }, ...extra });
let mongo, dir, file;

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('import'));
    await Product.init();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hb-import-'));
    file = path.join(dir, 'india.jsonl');
});
after(async () => { mock.restoreAll(); await mongoose.disconnect(); await mongo?.stop(); fs.rmSync(dir, { recursive: true, force: true }); });

const serve = (rows, { cut = 0, columns = COLUMNS } = {}) => {
    const table = [columns.join('\t'), ...rows.map(row => columns.map(c => row[c] || '').join('\t'))].join('\n');
    const zipped = zlib.gzipSync(`${table}\n`);
    mock.method(axios, 'get', async () => ({ data: Readable.from([zipped.subarray(0, zipped.length - cut)]), headers: { 'last-modified': 'Mon, 28 Dec 2026 10:06:11 GMT' } }));
};
const lines = () => fs.readFileSync(file, 'utf8').trim().split('\n').map(line => JSON.parse(line));

test('the download keeps only products from India', async () => {
    serve([
        { code: '8900000000011', product_name: 'Chikki "special"', countries_tags: 'en:france,en:india', allergens: 'en:peanuts', sugars_100g: '30' },
        { code: '8900000000028', product_name: 'Elsewhere', countries_tags: 'en:british-indian-ocean-territory' }
    ]);
    await download(file, { log: () => {} });
    const [first, ...products] = lines();
    assert.equal(first.savedAt, '2026-12-28T10:06:11.000Z');
    assert.equal(products.length, 1);
    assert.deepEqual([products[0].product_name, products[0].allergens_tags, products[0].nutriments], ['Chikki "special"', ['en:peanuts'], { sugars_100g: '30' }]);
});

test('a broken or changed download is refused and keeps the last good file', async () => {
    const india = { code: '8900000000035', product_name: 'New', countries_tags: 'en:india' };
    serve([india], { cut: 12 });
    await assert.rejects(download(file, { log: () => {} }));
    serve([india], { columns: COLUMNS.filter(c => c !== 'allergens') });
    await assert.rejects(download(file, { log: () => {} }), /Missing: allergens/);
    assert.equal(lines()[1].code, '8900000000011');
});

test('loading adds products, leaves ours alone and can be repeated', async () => {
    const savedAt = new Date();
    const code = (n) => `89000000001${n}`;
    await Product.create([
        { barcode: code(10), name: 'Corrected by hand', source: 'manual', ingredientsText: 'Peanuts' },
        { barcode: code(11), name: 'Newer', source: 'openfoodfacts', checkedAt: new Date(Date.now() + 1000) },
        { barcode: code(12), name: 'Older', source: 'openfoodfacts', partial: true, checkedAt: new Date(0) },
        { barcode: code(18), name: 'Scanned', source: 'openfoodfacts', checkedAt: new Date(0) }
    ]);
    await Product.collection.insertOne({ barcode: code(13), name: 'Before Phase 1', ingredients: ['salt'] });
    const products = [chips(code(10)), chips(code(11)), chips(code(12)), chips(code(13)), chips(code(14)), chips(code(14)), chips(code(18)),
        chips('123'), chips(code(15), { product_name: '' }), chips(code(16), { ingredients_text: '' }), chips(code(17), { ingredients_text: 'Kartoffeln, Palmöl' })];
    fs.writeFileSync(file, [{ savedAt }, ...products].map(p => `${JSON.stringify(p)}\n`).join(''));

    const expected = { added: 1, updated: 1, kept: 4, skipped: 5 };
    assert.deepEqual(await load(file, { dryRun: true }), expected);
    assert.equal(await Product.countDocuments(), 5);
    assert.deepEqual(await load(file), expected);
    const names = Object.fromEntries((await Product.find().lean()).map(p => [p.barcode, p.name]));
    assert.deepEqual(names, { [code(10)]: 'Corrected by hand', [code(11)]: 'Newer', [code(12)]: 'Chips', [code(13)]: 'Before Phase 1', [code(14)]: 'Chips', [code(18)]: 'Scanned' });
    assert.equal((await Product.findOne({ barcode: code(14) })).analysis.status, 'LIMIT');
    assert.deepEqual(await load(file), { added: 0, updated: 0, kept: 6, skipped: 5 });
});

test('an imported product never hides an allergy', async () => {
    const [scanned, better] = ['8900000000202', '8900000000219'];
    const allergic = [{ id: 'me', name: 'A', profile: { allergens: ['Peanuts'] } }];
    const statusOf = async () => present(await findProduct(scanned), allergic).status;
    const extra = { ingredients_text: 'Rice, salt', categories_tags: ['en:snacks'], nutriments: { sugars_100g: '1', 'saturated-fat_100g': '0.5', salt_100g: '0.1' } };
    fs.writeFileSync(file, [{ savedAt: new Date() }, chips(scanned, extra), chips(better, extra)].map(p => `${JSON.stringify(p)}\n`).join(''));
    await load(file);
    const answer = (fn) => mock.method(axios, 'get', async () => fn());
    const gone = (status) => () => { throw Object.assign(new Error('x'), { response: { status } }); };

    // The live source is down, or does not know it: "check the pack", never "OK"
    for (const status of [500, 404]) {
        answer(gone(status));
        assert.equal(await statusOf(), 'UNKNOWN');
        assert.deepEqual(await findAlternatives({ barcode: '1', categoryTags: ['en:snacks'] }, allergic), []);
    }
    answer(() => ({ data: { status: 1, product: { ...chips(better, extra), allergens_tags: ['en:peanuts'] } } }));
    assert.deepEqual(await findAlternatives({ barcode: '1', categoryTags: ['en:snacks'] }, allergic), []);
    assert.equal(await statusOf(), 'AVOID');
});

test('a completed product is offered as a better option', async () => {
    const code = '8900000000301';
    const raw = chips(code, { ingredients_text: 'Rice, salt', categories_tags: ['en:puffs'], nutriments: { sugars_100g: '1', 'saturated-fat_100g': '0.5', salt_100g: '0.1' } });
    fs.writeFileSync(file, [{ savedAt: new Date() }, raw].map(p => `${JSON.stringify(p)}\n`).join(''));
    await load(file);
    mock.method(axios, 'get', async () => ({ data: { status: 1, product: raw } }));
    const found = await findAlternatives({ barcode: '1', categoryTags: ['en:puffs'] }, [{ id: 'me', name: 'A', profile: { allergens: ['Peanuts'] } }]);
    assert.deepEqual(found.map(p => [p.barcode, p.status]), [[code, 'OK']]);
    assert.equal((await Product.findOne({ barcode: code })).partial, false);
});

test('nothing is looked up for better options in a family without allergies', async () => {
    const code = '8900000000400';
    fs.writeFileSync(file, [{ savedAt: new Date() }, chips(code, { ingredients_text: 'Rice, salt', categories_tags: ['en:cakes'], nutriments: { sugars_100g: '1', 'saturated-fat_100g': '0.5', salt_100g: '0.1' } })].map(p => `${JSON.stringify(p)}\n`).join(''));
    await load(file);
    const lookup = mock.method(axios, 'get', async () => { throw new Error('unexpected'); });
    for (const people of [[], [{ id: 'me', name: 'A', profile: { dietType: 'Vegetarian' } }]]) {
        assert.equal((await findAlternatives({ barcode: '1', categoryTags: ['en:cakes'] }, people)).length, 1);
    }
    assert.equal(lookup.mock.callCount(), 0);
});

test('after "too many requests" Open Food Facts is left alone for a while', async () => {
    const lookup = mock.method(axios, 'get', async () => { throw Object.assign(new Error('x'), { response: { status: 429, headers: { 'retry-after': '60' } } }); });
    await assert.rejects(findProduct('8900000000501'));
    await assert.rejects(findProduct('8900000000502'));
    assert.equal(lookup.mock.callCount(), 1);
    const now = Date.now();
    mock.method(Date, 'now', () => now + 61000);
    await assert.rejects(findProduct('8900000000503'));
    assert.equal(lookup.mock.callCount(), 2);
    Date.now.mock.restore();
});

test('details complete a partial product: allergens, traces and an English text', async () => {
    const [known, foreign] = ['8900000000608', '8900000000615'];
    fs.writeFileSync(file, [{ savedAt: new Date() }, chips(known), chips(foreign, { ingredients_text: 'Kartoffeln, Palmöl' })].map(p => `${JSON.stringify(p)}\n`).join(''));
    assert.equal((await load(file)).added, 1);
    const detailsFile = path.join(dir, 'details.jsonl');
    fs.writeFileSync(detailsFile, [
        { code: known, allergens_tags: ['en:peanuts'], traces_tags: ['en:milk'], texts: null },
        { code: foreign, allergens_tags: null, traces_tags: null, texts: [{ lang: 'main', text: 'Kartoffeln' }, { lang: 'en', text: 'Potatoes, palm oil, salt' }] }
    ].map(p => `${JSON.stringify(p)}\n`).join(''));
    const { added, updated } = await load(file, { detailsFile });
    assert.deepEqual([added, updated], [1, 1]);
    const lookup = mock.method(axios, 'get', async () => { throw new Error('unexpected'); });
    const status = async (code, allergen) => present(await findProduct(code), [{ id: 'me', name: 'A', profile: { allergens: [allergen] } }]).status;
    assert.deepEqual([await status(known, 'Peanuts'), await status(known, 'Dairy'), await status(foreign, 'Peanuts')], ['AVOID', 'AVOID', 'LIMIT']);
    assert.equal(lookup.mock.callCount(), 0);
});
