const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Product = require('../models/productModel');
const { findProduct, findAlternatives, present, save, LookupUnavailable } = require('../services/productService');

const OLD = 'Old', CODE = '8900000000011';
const LOW = { sugars: 1, saturates: 0.5, salt: 0.1 };
const peopleWith = (profile) => [{ id: 'me', name: 'A', profile }];
let mongo, lookup;

const answer = (product) => lookup.mock.mockImplementation(async () => ({ data: { status: 1, product } }));
const fail = (response, code) => lookup.mock.mockImplementation(async () => { throw Object.assign(new Error('x'), { response, code }); });

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('products'));
    await Product.init();
    lookup = mock.method(axios, 'get', async () => { throw new Error('unexpected'); });
});
after(async () => { await mongoose.disconnect(); await mongo?.stop(); });

test('unknown barcode is "not found", not a server problem', async () => {
    fail({ status: 404 });
    assert.equal(await findProduct(CODE), null);
});

test('a slow database is reported as unavailable', async () => {
    fail(undefined, 'ECONNABORTED');
    await assert.rejects(findProduct(CODE), LookupUnavailable);
});

test('a new product is saved once and then served from our database', async () => {
    answer({ product_name: 'Chips', ingredients_text: 'Potato, palm oil, salt', categories_tags: ['en:snacks', 'en:chips'], nutriments: { sugars_100g: 1, 'saturated-fat_100g': 14, salt_100g: 1.6 } });
    const before = lookup.mock.callCount();
    await findProduct(CODE);
    const again = await findProduct(CODE);
    assert.equal(lookup.mock.callCount(), before + 1);
    assert.equal(again.analysis.status, 'LIMIT');
});

test('products saved before Phase 1 are corrected on the next scan', async () => {
    await Product.collection.insertOne({ barcode: '8900000000028', name: OLD, ingredients: ['milk solids'], analysis: { status: 'GREEN' } });
    answer({ product_name: 'Milk powder', ingredients_text: 'Milk solids', nutriments: {} });
    const product = await findProduct('8900000000028');
    assert.equal(product.name, 'Milk powder');
    assert.equal(present(product, peopleWith({ allergens: ['Dairy'] })).analysis.status, 'AVOID');
});

test('an old product still works when Open Food Facts is down or does not know it', async () => {
    await Product.collection.insertOne({ barcode: '8900000000035', name: OLD, ingredients: ['groundnut', 'salt'], analysis: { status: 'GREEN' } });
    fail(undefined, 'ECONNABORTED');
    assert.equal(present(await findProduct('8900000000035'), peopleWith({ allergens: ['Peanuts'] })).analysis.status, 'AVOID');
    fail({ status: 404 });
    const kept = await findProduct('8900000000035');
    assert.deepEqual([kept.source, kept.ingredientsText], ['manual', 'groundnut, salt']);
});

test('better options are OK for this user', async () => {
    const add = (barcode, name, ingredientsText) => save(barcode, { name, ingredientsText, nutrition: LOW, categoryTags: ['en:snacks', 'en:chips'] }, 'manual');
    await add('8900000000042', 'Rice puffs', 'Rice, salt');
    await add('8900000000059', 'Nut mix', 'Peanuts, salt');
    const chips = await Product.findOne({ barcode: CODE });
    const names = async (people) => (await findAlternatives(chips, people)).map(p => p.name).sort();
    assert.deepEqual(await names([]), ['Nut mix', 'Rice puffs']);
    assert.deepEqual(await names([...peopleWith({}), ...peopleWith({ allergens: ['Peanuts'] })]), ['Rice puffs']);
});
