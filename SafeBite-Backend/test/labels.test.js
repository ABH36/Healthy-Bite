const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Label = require('../models/Label');
const AiBudget = require('../models/AiBudget');
const { toFacts, highestCost } = require('../services/labelReader');

const PHOTO = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(3000)]).toString('base64');
const ANSWER = {
    is_food_label: true, name: 'Masala Peanuts', brand: 'Local', ingredients: 'Peanuts (70%), gram flour, salt, spices, acidity regulator (INS 330).',
    contains: 'Contains: Peanuts.', may_contain: 'milk and soy', complete: true, translated: false,
    basis: 'per_100g', serving_size: 30, sugar_g: 2, saturated_fat_g: 6.5, sodium_mg: 800, salt_g: null, is_drink: false
};
let mongo, server, base, ai, aiRequests, aiReply;

const phone = () => {
    const headers = { 'content-type': 'application/json', 'x-device-id': `device_${crypto.randomUUID()}`, 'x-device-key': crypto.randomBytes(32).toString('hex') };
    const call = async (method, path, body, extra) => {
        const res = await fetch(base + path, { method, headers: { ...headers, ...extra }, body: body && JSON.stringify(body) });
        return { status: res.status, data: await res.json().catch(() => null) };
    };
    return { call, read: (images = [PHOTO]) => call('POST', '/api/labels/read', { images }), add: (extra) => call('POST', '/api/labels', { barcode: '8900000000011', name: 'Masala Peanuts', ingredients: 'Peanuts, salt', nutrition: { sugars: 2, saturates: 1, salt: 0.2 }, ...extra }) };
};
const admin = () => ({ authorization: `Bearer ${jwt.sign({ role: 'admin' }, process.env.JWT_SECRET)}` });
const month = async () => (await AiBudget.findOne({ _id: /^month:/ }).lean()) || { microUsd: 0, reads: 0 };
const reply = (answer, extra) => () => [200, { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: JSON.stringify(answer) }], usage: { input_tokens: 5000, output_tokens: 500 }, ...extra }];

before(async () => {
    // A local stand-in for the Anthropic API: the real SDK sends real requests to it, nothing leaves this computer
    ai = http.createServer((req, res) => {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            aiRequests.push({ url: req.url, headers: req.headers, body: JSON.parse(body) });
            const [status, data] = aiReply();
            res.writeHead(status, { 'content-type': 'application/json' });
            res.end(JSON.stringify(data));
        });
    }).listen(0);
    await new Promise(resolve => ai.once('listening', resolve));
    Object.assign(process.env, { ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: `http://127.0.0.1:${ai.address().port}`, JWT_SECRET: crypto.randomBytes(32).toString('hex'), AI_MODEL: '', AI_MONTHLY_LIMIT_USD: '', GEMINI_API_KEY: '', GEMINI_BASE_URL: `http://127.0.0.1:${ai.address().port}`, NODE_ENV: 'test' });
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('labels'));
    await Label.init();
    mock.method(axios, 'get', async () => { throw Object.assign(new Error('x'), { response: { status: 404 } }); });
    server = require('../app')().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server?.close(); ai?.close(); ai?.closeAllConnections(); await mongoose.disconnect(); await mongo?.stop(); });
const CLAUDE = { ANTHROPIC_API_KEY: 'test-key', GEMINI_API_KEY: '', AI_MODEL: '', GEMINI_PAID_PLAN: '', NODE_ENV: 'test' };
beforeEach(async () => { Object.assign(process.env, CLAUDE); aiRequests = []; aiReply = reply(ANSWER); process.env.AI_MONTHLY_LIMIT_USD = ''; await AiBudget.deleteMany(); });

test('a photo becomes text and numbers for the user to check, and nothing is saved', async () => {
    const { status, data } = await phone().read([PHOTO, PHOTO]);
    assert.equal(status, 200);
    assert.deepEqual(data.data, {
        name: 'Masala Peanuts', brand: 'Local', isDrink: false, complete: true, translated: false,
        ingredients: 'Peanuts (70%), gram flour, salt, spices, acidity regulator (INS 330). Contains Peanuts. May contain milk and soy',
        nutrition: { sugars: 2, saturates: 6.5, salt: 2 }
    });
    assert.equal(await Label.countDocuments(), 0);
});

test('the AI gets the photos and nothing about the person', async () => {
    const p = phone();
    await p.call('PUT', '/api/user/update', { consent: true, name: 'Secretname', allergens: ['Peanuts'] });
    await p.read([PHOTO]);
    const [{ body, headers }] = aiRequests;
    assert.deepEqual([body.model, body.fallbacks, body.messages[0].content.map(c => c.type)], ['claude-opus-5-6', 'default', ['image', 'text']]);
    assert.doesNotMatch(JSON.stringify([body, headers]), /Secretname|device_/);
    assert.equal(body.output_config.format.type, 'json_schema');
});

test('printed values are converted by our code', () => {
    const facts = (extra) => toFacts({ ...ANSWER, ...extra });
    assert.deepEqual(facts({ basis: 'per_serving', serving_size: 25, sugar_g: 5, saturated_fat_g: 1, sodium_mg: 100 }).nutrition, { sugars: 20, saturates: 4, salt: 1 });
    assert.deepEqual(facts({ basis: 'per_serving', serving_size: null }).nutrition, { sugars: null, saturates: null, salt: null });
    assert.deepEqual(facts({ basis: 'unknown' }).nutrition, { sugars: null, saturates: null, salt: null });
    assert.deepEqual(facts({ sugar_g: 250, saturated_fat_g: -1, sodium_mg: null, salt_g: 1.2 }).nutrition, { sugars: null, saturates: null, salt: 1.2 });
    assert.equal(facts({ ingredients: null, contains: null, may_contain: 'None' }).ingredients, '');
    assert.equal(facts({ ingredients: null }).complete, false);
});

test('bad input is refused before any money is spent', async () => {
    const p = phone();
    for (const images of [[], [PHOTO, PHOTO, PHOTO, PHOTO], ['not a photo'], [{ $ne: 1 }], [Buffer.from('%PDF-1.4').toString('base64')], ['/9j/' + 'A'.repeat(2_000_001)]]) {
        assert.equal((await p.read(images)).status, 400);
    }
    assert.equal((await fetch(`${base}/api/labels/read`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ images: [PHOTO] }) })).status, 401);
    assert.equal(aiRequests.length, 0);
});

test('the real cost is booked, also when the answer is useless', async () => {
    const p = phone();
    await p.read();
    assert.deepEqual([(await month()).microUsd, (await month()).reads], [30000, 1]); // 5000 x $4 + 500 x $20 per million
    aiReply = reply({ ...ANSWER, is_food_label: false });
    assert.equal((await p.read()).data.code, 'NOT_A_LABEL');
    aiReply = reply(ANSWER, { stop_reason: 'max_tokens' });
    assert.deepEqual([(await p.read()).status, (await month()).microUsd], [502, 90000]);
    aiReply = () => [429, { type: 'error', error: { type: 'rate_limit_error', message: 'x' } }];
    assert.deepEqual([(await p.read()).status, (await month()).microUsd], [502, 90000]);
});

test('the monthly limit cannot be passed, not even by parallel requests', async () => {
    process.env.AI_MONTHLY_LIMIT_USD = String(highestCost(1) * 2 / 1e6);
    aiReply = reply(ANSWER, { usage: { input_tokens: highestCost(1) / 4, output_tokens: 0 } }); // every read is as expensive as possible
    const results = await Promise.all(Array.from({ length: 5 }, () => phone().read()));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 200, 503, 503, 503]);
    assert.equal(aiRequests.length, 2);
    process.env.AI_MONTHLY_LIMIT_USD = 'five';
    assert.equal((await phone().read()).data.code, 'MONTHLY_LIMIT');
});

test('one person can read 10 photos a day', async () => {
    const p = phone();
    const codes = [];
    for (let i = 0; i < 11; i++) codes.push((await p.read()).status);
    assert.deepEqual(codes, [...Array(10).fill(200), 429]);
    assert.equal((await phone().read()).status, 200);
});

test('a confirmed label works for this family, stays careful about allergies and is hidden from others', async () => {
    const [mine, other] = [phone(), phone()];
    const scan = (p) => p.call('GET', '/api/products/barcode/8900000000011');
    assert.equal((await scan(mine)).status, 404);
    await mine.call('PUT', '/api/user/update', { consent: true, name: 'Asha', allergens: ['Peanuts'] });
    assert.equal((await mine.add()).data.data.status, 'AVOID');
    await mine.call('PUT', '/api/user/update', { name: 'Asha', allergens: ['Soy'] });
    const { data } = (await scan(mine)).data;
    assert.deepEqual([data.source, data.status], ['label', 'UNKNOWN']);
    assert.ok(data.analysis.reasons.some(r => r.code === 'allergen-partial'));
    assert.equal((await scan(other)).status, 404);
    assert.equal((await mine.call('POST', '/api/user/log', { barcode: '8900000000011' })).status, 200);
});

test('a label without readable ingredients or with wrong values is refused', async () => {
    const p = phone();
    assert.equal((await p.add({ ingredients: 'मूंगफली, नमक' })).data.code, 'NOT_READABLE');
    for (const extra of [{ ingredients: { $ne: 1 } }, { name: ' ' }, { barcode: '12' }, { nutrition: { sugars: 101 } }, { nutrition: { salt: 'x' } }]) assert.equal((await p.add(extra)).status, 400);
});

test('an admin sees new labels without their sender, and adding the product shows it to everyone', async () => {
    const p = phone();
    await p.add({ barcode: '8900000000028' });
    assert.equal((await p.call('GET', '/api/admin/labels')).status, 401);
    const { data } = await p.call('GET', '/api/admin/labels', undefined, admin());
    const label = data.data.find(l => l.barcode === '8900000000028');
    assert.equal(label.user, undefined);
    assert.equal(data.ai.limitUsd, 5);
    await p.call('POST', '/api/products', { barcode: label.barcode, name: label.name, ingredients: label.ingredientsText }, admin());
    assert.equal((await phone().call('GET', '/api/products/barcode/8900000000028')).status, 200);
    const left = await p.call('GET', '/api/admin/labels', undefined, admin());
    assert.ok(!left.data.data.some(l => l.barcode === '8900000000028'));
});

test('added labels are part of the download and of deletion', async () => {
    const p = phone();
    await p.add({ barcode: '8900000000035' });
    assert.deepEqual((await p.call('GET', '/api/user/export')).data.productsYouAdded.map(l => l.barcode), ['8900000000035']);
    await p.call('DELETE', '/api/user', { confirm: 'DELETE' });
    assert.equal(await Label.countDocuments({ barcode: '8900000000035' }), 0);
});

const GEMINI = { ANTHROPIC_API_KEY: '', GEMINI_API_KEY: 'gemini-key' };
const geminiReply = (answer, extra) => [200, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'thinking', thought: true }, { text: JSON.stringify(answer) }] }, ...extra }], usageMetadata: { promptTokenCount: 2000, candidatesTokenCount: 300, thoughtsTokenCount: 100 } }];
const busy = [503, { error: { status: 'UNAVAILABLE' } }];

test('Gemini reads the same way, books its cost and gets nothing about the person', async () => {
    Object.assign(process.env, GEMINI);
    aiReply = () => geminiReply(ANSWER);
    const { status, data } = await phone().read();
    assert.deepEqual([status, data.data.name, data.data.nutrition], [200, 'Masala Peanuts', { sugars: 2, saturates: 6.5, salt: 2 }]);
    assert.match(aiRequests[0].url, /gemini-3\.5-flash-lite:generateContent$/); // the key is not in the address
    assert.equal(aiRequests[0].headers['x-goog-api-key'], 'gemini-key');
    assert.doesNotMatch(JSON.stringify(aiRequests), /device_/);
    assert.equal((await month()).microUsd, 1600); // 2000 x $0.30 + 400 x $2.50 per million
});

test('a busy Gemini is tried again, then its backup model, and refusals are free', async () => {
    Object.assign(process.env, GEMINI);
    const answers = [busy, busy, geminiReply(ANSWER)];
    aiReply = () => answers.shift();
    assert.equal((await phone().read()).status, 200);
    assert.deepEqual(aiRequests.map(r => r.url.match(/models\/(.*):/)[1]), ['gemini-3.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.6-flash']);
    assert.equal((await month()).microUsd, 6000);
    aiReply = () => [400, { error: { status: 'INVALID_ARGUMENT' } }];
    assert.equal((await phone().read()).status, 502);
    assert.deepEqual([aiRequests.length, (await month()).microUsd], [4, 6000]);
});

test('a cut-off or blocked Gemini answer is never used', async () => {
    Object.assign(process.env, GEMINI);
    for (const answer of [geminiReply(ANSWER, { finishReason: 'MAX_TOKENS' }), geminiReply(ANSWER, { finishReason: 'RECITATION' }), [200, { promptFeedback: { blockReason: 'OTHER' } }], [200, {}]]) {
        aiReply = () => answer;
        assert.equal((await phone().read()).status, 502);
    }
});

test('photos of users never go to the free Gemini plan', async () => {
    Object.assign(process.env, GEMINI, { NODE_ENV: 'production' });
    assert.equal((await phone().read()).data.code, 'AI_OFF');
    assert.equal(aiRequests.length, 0);
    Object.assign(process.env, { NODE_ENV: 'test', RENDER: 'true' });
    assert.equal((await phone().read()).data.code, 'AI_OFF');
    delete process.env.RENDER;
    Object.assign(process.env, { NODE_ENV: 'production', GEMINI_PAID_PLAN: 'yes' });
    aiReply = () => geminiReply(ANSWER);
    assert.equal((await phone().read()).status, 200);
});

test('missing numbers can be added, without touching our ingredients, allergens and known numbers', async () => {
    const barcode = '8900000000202';
    await require('../models/productModel').create({ barcode, name: 'Noodles', source: 'manual', dataVersion: 2, checkedAt: new Date(), ingredientsText: 'Wheat flour, salt. May contain mustard', allergenTags: ['en:peanuts'], nutrition: { sugars: 3 } });
    const [mine, other] = [phone(), phone()];
    const scan = async (p) => (await p.call('GET', `/api/products/barcode/${barcode}`)).data.data;
    const send = (body) => mine.call('POST', '/api/labels', { barcode, ...body });
    assert.equal((await scan(mine)).status, 'UNKNOWN');
    assert.equal((await send({ nutrition: { sugars: '', saturates: '' } })).status, 400);
    assert.equal((await send({ nutrition: { salt: 400 } })).status, 400);

    const saved = await send({ name: 'Changed', nutrition: { sugars: 90, saturates: 8, salt: 2 } });
    assert.deepEqual([saved.data.data.name, saved.data.data.status], ['Noodles', 'LIMIT']);
    assert.deepEqual(saved.data.data.analysis.nutrients.map(n => n.amount), [3, 8, 2]);
    assert.equal((await scan(other)).status, 'UNKNOWN');
    for (const allergen of ['Peanuts', 'Mustard']) {
        await mine.call('PUT', '/api/user/update', { consent: true, name: 'Asha', allergens: [allergen] });
        assert.equal((await scan(mine)).status, 'AVOID', allergen);
    }
    assert.equal((await Label.findOne({ barcode })).ingredientsText, 'Wheat flour, salt. May contain mustard'); // what the admin will see
});
