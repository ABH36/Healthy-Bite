const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const firebase = require('../config/firebaseAdmin');
const Device = require('../models/Device');
const User = require('../models/User');
const HealthCard = require('../models/HealthCard');
const { addToLog } = require('../services/foodLog');
const { ALLERGENS, DIETS, WATCH } = require('../engine/evaluate');

let mongo, server, base;
const call = async (method, url, body) => {
    const authorization = `Bearer ${jwt.sign({ role: 'admin' }, process.env.JWT_SECRET)}`;
    const res = await fetch(base + url, { method, headers: { 'content-type': 'application/json', authorization }, body: body && JSON.stringify(body) });
    return { status: res.status, data: await res.json() };
};

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('content'));
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    server = require('../app')().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { mock.restoreAll(); server?.close(); await mongoose.disconnect(); await mongo?.stop(); });

test('the streak counts days in a row, in the time zone of the user', () => {
    const user = new User({ deviceId: 'device_streak' });
    const eat = (time) => { addToLog(user, { barcode: '12345678', name: 'x', verdict: 'OK' }, 'Asia/Kolkata', new Date(time)); return [user.currentStreak, user.bestStreak]; };
    assert.deepEqual(eat('2026-12-28T18:00:00Z'), [1, 1]); // 23:30 in India
    assert.deepEqual(eat('2026-12-28T19:00:00Z'), [2, 2]); // 00:30 the next day
    assert.deepEqual(eat('2026-12-29T10:00:00Z'), [2, 2]);
    assert.deepEqual(eat('2027-01-02T10:00:00Z'), [1, 2]);
    assert.deepEqual(user.dailyLog.map(d => [d.date, d.products.length]), [['2026-12-28', 1], ['2026-12-29', 2], ['2027-01-02', 1]]);
});

test('an alert is checked, shown and sent once to every phone', async () => {
    const messages = [];
    mock.method(firebase, 'getMessaging', () => ({ sendEachForMulticast: async (m) => { messages.push(m); return { successCount: m.tokens.length }; } }));
    const user = new mongoose.Types.ObjectId();
    await Device.create([{ deviceId: 'device_a', keyHash: 'x', user, fcmToken: 'same' }, { deviceId: 'device_b', keyHash: 'x', user }]);
    await User.create({ deviceId: 'device_old', fcmToken: 'same' });

    const good = { title: 'Recall', message: 'Do not eat it', level: 'warning', expiryHours: 24 };
    for (const bad of [{ title: ' ' }, { level: 'panic' }, { expiryHours: 'soon' }, { expiryHours: 0 }]) assert.equal((await call('POST', '/api/admin/alert', { ...good, ...bad })).status, 400);
    assert.deepEqual((await call('POST', '/api/admin/alert', good)).data.push, { sent: 1, phones: 1 });
    assert.deepEqual(messages, [{ notification: { title: 'Recall', body: 'Do not eat it' }, tokens: ['same'] }]);

    const { data } = await call('GET', '/api/alerts');
    assert.equal(data.data.length, 1);
    await call('DELETE', `/api/admin/alert/${data.data[0]._id}`);
    assert.equal((await call('GET', '/api/alerts')).data.data.length, 0);
});

test('the daily card uses the language of the user, then English, then the built-in one', async () => {
    const title = async (lang) => (await call('GET', `/api/content/daily-card?lang=${lang}`)).data.data.title;
    assert.equal(await title('hi'), 'छुपी हुई चीनी');
    await HealthCard.collection.insertOne({ title: 'Old card', tip: 'x', poisonName: 'y', type: 'alert', language: 'en', isActive: true });
    assert.equal(await title('hi'), 'Old card');
    await call('POST', '/api/content/card', { title: 'नया', tip: 'x', language: 'hi' });
    assert.deepEqual([await title('hi'), await title('en')], ['नया', 'Old card']);
    assert.equal((await call('POST', '/api/content/card', { title: 'A', tip: 'x', language: 'fr' })).status, 400);
});

test('the app offers exactly what the rules can check', async () => {
    const people = await import(pathToFileURL(path.join(__dirname, '../../safebite-frontend/src/utils/people.js')));
    const values = (list) => list.map(([value]) => value).sort();
    assert.deepEqual(values(people.ALLERGENS), [...ALLERGENS].sort());
    assert.deepEqual(values(people.DIETS), [...DIETS].sort());
    assert.deepEqual(values(people.WATCH), [...WATCH].sort());
    assert.deepEqual(values(people.AGE_GROUPS), [...User.AGE_GROUPS].sort());
});
