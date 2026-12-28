const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { hashPassword } = require('../utils/password');
const { findEnvProblems, LEAKED_SECRETS } = require('../config/env');

const BARCODE = '8901058000290';
const PASSWORD = 'a-long-test-password';
let mongo, server, base, User, Review, Audit;

const newDevice = () => ({ 'x-device-id': `device_${crypto.randomUUID()}`, 'x-device-key': crypto.randomBytes(32).toString('hex') });

const call = async (method, path, { body, headers = {} } = {}) => {
    const res = await fetch(base + path, {
        method,
        headers: { 'content-type': 'application/json', ...headers },
        body: body && JSON.stringify(body)
    });
    return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
};

const saveProfile = (headers, extra = {}) => call('PUT', '/api/user/update', {
    headers, body: { name: 'Asha', age: 9, gender: 'Female', watch: ['Sugar'], allergens: ['Peanuts'], dietType: 'Jain', ...extra }
});

before(async () => {
    // Always a throwaway database: never reads .env
    mongo = await MongoMemoryServer.create();
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    process.env.ADMIN_PASSWORD_HASH = hashPassword(PASSWORD);
    process.env.FRONTEND_URL = 'https://app.example';
    process.env.NODE_ENV = 'production';
    await mongoose.connect(mongo.getUri('test'));
    User = require('../models/userModel');
    Review = require('../models/Review');
    Audit = require('../models/AdminAudit');
    await require('../models/productModel').create({ barcode: BARCODE, name: 'Noodles', source: 'manual', dataVersion: 2, checkedAt: new Date(), ingredientsText: 'Hydrolysed groundnut protein, Sugar', nutrition: { sugars: 1, saturates: 1, salt: 0.1 } });
    server = require('../app')().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    server?.close();
    await mongoose.disconnect();
    await mongo?.stop();
});

test('a user can save and read their own profile', async () => {
    const me = newDevice();
    assert.equal((await saveProfile(me)).status, 200);
    const { status, data } = await call('GET', '/api/user/me', { headers: me });
    assert.equal(status, 200);
    assert.deepEqual(data.data.healthProfile.allergens, ['Peanuts']);
    assert.ok(!JSON.stringify(data).includes('deviceKeyHash'));
});

test('knowing a device ID is not enough to read or change a profile', async () => {
    const victim = newDevice();
    await saveProfile(victim);
    const attacker = { ...newDevice(), 'x-device-id': victim['x-device-id'] };

    assert.equal((await call('GET', '/api/user/me', { headers: attacker })).status, 401);
    assert.equal((await saveProfile(attacker, { allergens: [] })).status, 401);
    assert.equal((await call('GET', '/api/user/me', { headers: { 'x-device-id': victim['x-device-id'] } })).status, 401);
    assert.equal((await call('GET', `/api/user/${victim['x-device-id']}`, { headers: newDevice() })).status, 404);

    const { data } = await call('GET', '/api/user/me', { headers: victim });
    assert.deepEqual(data.data.healthProfile.allergens, ['Peanuts']);
});

test('parallel first requests from a new phone all succeed', async () => {
    const me = newDevice();
    const results = await Promise.all(Array.from({ length: 6 }, () => call('GET', '/api/user/me', { headers: me })));
    assert.deepEqual(results.map(r => r.status), Array(6).fill(200));
});

test('old profiles can be claimed, unless their ID was public through a review', async () => {
    await User.create([{ deviceId: 'device_old-quiet' }, { deviceId: 'device_old-reviewer' }]);
    await Review.create({ barcode: BARCODE, deviceId: 'device_old-reviewer', healthRating: 3, tasteRating: 3, comment: 'ok' });

    assert.equal((await call('GET', '/api/user/me', { headers: { ...newDevice(), 'x-device-id': 'device_old-quiet' } })).status, 200);
    const refused = await call('GET', '/api/user/me', { headers: { ...newDevice(), 'x-device-id': 'device_old-reviewer' } });
    assert.equal(refused.status, 401);
    assert.equal(refused.data.code, 'DEVICE_REJECTED');
});

test('reviews do not expose device IDs and are limited to one per person', async () => {
    const me = newDevice();
    const body = { barcode: BARCODE, healthRating: 2, tasteRating: 4, comment: 'Too salty' };
    const posted = await call('POST', '/api/reviews', { headers: me, body });
    await call('POST', '/api/reviews', { headers: me, body: { ...body, comment: 'Edited' } });
    const { data } = await call('GET', `/api/reviews/${BARCODE}`);

    assert.equal(posted.status, 200);
    assert.ok(!JSON.stringify([posted.data, data]).includes('device_'));
    assert.equal(await Review.countDocuments({ deviceId: me['x-device-id'] }), 1);
});

test('a scan uses the profile of its owner and works without one', async () => {
    const me = newDevice();
    await saveProfile(me, { watch: [], dietType: 'No Preference' });
    const mine = await call('GET', `/api/products/barcode/${BARCODE}`, { headers: me });
    const guest = await call('GET', `/api/products/barcode/${BARCODE}`);
    assert.equal(mine.data.data.analysis.status, 'AVOID');
    assert.equal(guest.status, 200);
    assert.ok(!guest.data.data.analysis.reasons.some(r => r.code === 'allergen'));
});

test('unknown allergies are refused, not silently dropped', async () => {
    assert.equal((await saveProfile(newDevice(), { allergens: ['Peanuts', 'Kiwi'] })).status, 400);
});

test('eating something is logged with its verdict and keeps the streak', async () => {
    const me = newDevice();
    await saveProfile(me, { watch: [], dietType: 'No Preference' });
    let last;
    for (let i = 0; i < 3; i++) last = await call('POST', '/api/user/log', { headers: me, body: { barcode: BARCODE } });
    assert.deepEqual([last.status, last.data.currentStreak, last.data.itemsToday], [200, 1, 3]);
    const { data } = await call('GET', '/api/user/me', { headers: me });
    assert.equal(data.data.dailyLog[0].products[0].verdict, 'AVOID');
});

test('database operators and patterns in input are harmless', async () => {
    const me = newDevice();
    assert.equal((await call('POST', '/api/report', { headers: me, body: { barcode: { $ne: null }, issueType: 'Other' } })).status, 400);
    assert.equal((await call('POST', '/api/user/log', { headers: me, body: { barcode: { $ne: null } } })).status, 400);
    const search = await call('GET', '/api/products/search-ingredient?query=' + encodeURIComponent('(.*'));
    assert.equal(search.status, 200);
    assert.equal(search.data.count, 0);
});

test('admin routes reject missing, forged and leaked credentials', async () => {
    const forged = [
        ...LEAKED_SECRETS.map(secret => jwt.sign({ role: 'admin' }, secret)),
        jwt.sign({ role: 'admin' }, '', { algorithm: 'none' })
    ];
    assert.equal((await call('GET', '/api/admin/stats')).status, 401);
    for (const token of forged) {
        assert.equal((await call('GET', '/api/admin/stats', { headers: { authorization: `Bearer ${token}` } })).status, 401);
    }
    assert.equal((await call('GET', '/api/backup/list')).status, 401);
    assert.equal((await call('POST', '/api/content/card', { body: {} })).status, 401);
    assert.equal(await Audit.countDocuments(), 0);
});

test('admin login works with the password, then blocks repeated guesses', async () => {
    const ok = await call('POST', '/api/admin/login', { body: { password: PASSWORD } });
    assert.equal(ok.status, 200);
    assert.equal((await call('GET', '/api/admin/stats', { headers: { authorization: `Bearer ${ok.data.token}` } })).status, 200);
    assert.equal(await Audit.countDocuments(), 1);

    const guesses = [];
    for (let i = 0; i < 7; i++) guesses.push((await call('POST', '/api/admin/login', { body: { password: LEAKED_SECRETS[1] } })).status);
    assert.deepEqual(guesses, [401, 401, 401, 401, 401, 429, 429]);
});

test('request limits are counted per client, not for everyone together', async () => {
    const left = async (ip) => Number((await call('GET', '/api/alerts', { headers: { 'x-forwarded-for': ip } })).headers.get('ratelimit-remaining'));
    const first = await left('203.0.113.1');
    await left('203.0.113.1');
    assert.equal(await left('203.0.113.2'), first);
    assert.equal(await left('203.0.113.1'), first - 2);
});

test('only our own site is allowed by CORS', async () => {
    const origin = async (value) => (await call('GET', '/health', { headers: { origin: value } })).headers.get('access-control-allow-origin');
    assert.equal(await origin('https://app.example'), 'https://app.example');
    assert.notEqual(await origin('https://evil.example'), 'https://evil.example');
});

test('the server refuses unsafe settings', () => {
    const good = { MONGO_URI: 'x', JWT_SECRET: 'a'.repeat(64), ADMIN_PASSWORD_HASH: hashPassword('x'), FRONTEND_URL: 'https://a.example', NODE_ENV: 'production' };
    assert.deepEqual(findEnvProblems(good), []);
    assert.equal(findEnvProblems({}).length, 3);
    assert.equal(findEnvProblems({ ...good, JWT_SECRET: LEAKED_SECRETS[0] }).length, 1);
    assert.equal(findEnvProblems({ ...good, FRONTEND_URL: '' }).length, 1);
});
