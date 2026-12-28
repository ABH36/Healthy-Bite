const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const StockItem = require('../models/StockItem');
const Device = require('../models/Device');
const { sendReminders } = require('../services/expiryReminders');
const { isDay, addDays } = require('../utils/days');

const NOW = new Date('2026-12-28T20:00:00Z'); // already 29 December in India
let mongo, server, base;

const phone = () => {
    const headers = { 'content-type': 'application/json', 'x-device-id': `device_${crypto.randomUUID()}`, 'x-device-key': crypto.randomBytes(32).toString('hex') };
    const call = async (method, path, body, extra) => {
        const res = await fetch(base + path, { method, headers: { ...headers, ...extra }, body: body && JSON.stringify(body) });
        return { status: res.status, data: await res.json().catch(() => null) };
    };
    return { id: headers['x-device-id'], call, add: (name, expiresOn) => call('POST', '/api/stock', { name, expiresOn }), names: async () => (await call('GET', '/api/stock')).data.data.map(i => i.name) };
};
const fakeMessaging = (failFor) => {
    const messages = [];
    return { messages, send: async (m) => { if (m.token === failFor) throw Object.assign(new Error('x'), { code: 'messaging/registration-token-not-registered' }); messages.push(m); } };
};

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('stock'));
    process.env.JOB_SECRET = 's'.repeat(40);
    server = require('../app')().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server?.close(); await mongoose.disconnect(); await mongo?.stop(); });

test('the list shows what expires first', async () => {
    const p = phone();
    await p.add('Salt');
    await p.add('Bread', '2026-12-31');
    await p.add('Milk', '2026-12-29');
    assert.deepEqual(await p.names(), ['Milk', 'Bread', 'Salt']);
});

test('wrong names, dates and pictures are refused', async () => {
    const p = phone();
    for (const body of [{}, { name: ' ' }, { name: { $ne: 1 } }, { name: 'A', expiresOn: '2026-02-30' }, { name: 'A', expiresOn: 'soon' }, { name: 'A', barcode: '12' }, { name: 'A', image: 'javascript:alert(1)' }]) {
        assert.equal((await p.call('POST', '/api/stock', body)).status, 400, JSON.stringify(body));
    }
    assert.deepEqual([isDay('2028-02-29'), isDay('2027-02-29'), addDays('2026-12-30', 3)], [true, false, '2027-01-02']);
});

test('nobody can see, change or remove the things of another family', async () => {
    const [mine, other] = [phone(), phone()];
    const { data } = await mine.add('Milk', '2026-12-29');
    const path = `/api/stock/${data.data.id}`;
    assert.deepEqual(await other.names(), []);
    assert.equal((await other.call('PUT', path, { expiresOn: '2030-01-01' })).status, 404);
    assert.equal((await other.call('DELETE', path)).status, 404);
    assert.equal((await mine.call('DELETE', '/api/stock/not-an-id')).status, 404);
    assert.equal((await mine.call('PUT', path, { expiresOn: '2026-12-30' })).data.data.expiresOn, '2026-12-30');
    assert.equal((await mine.call('DELETE', path)).status, 200);
});

test('one reminder per phone, in its language, and each thing only once', async () => {
    await StockItem.deleteMany();
    const p = phone();
    await p.call('POST', '/api/user/fcm', { token: 'phone-hi', language: 'hi' });
    for (const [name, day] of [['Old', '2026-12-28'], ['Milk', '2026-12-29'], ['Bread', '2027-01-01'], ['Curd', '2026-12-30'], ['Paneer', '2026-12-31'], ['Later', '2027-01-02'], ['Salt']]) await p.add(name, day);
    const messaging = fakeMessaging();
    assert.deepEqual(await sendReminders(NOW, messaging), { sent: 1, families: 1 });
    assert.equal(messaging.messages[0].notification.body, 'Milk, Curd, Paneer और 1 चीज़ें');
    assert.equal((await sendReminders(NOW, messaging)).sent, 0);
    await p.call('PUT', `/api/stock/${(await StockItem.findOne({ name: 'Milk' }))._id}`, { expiresOn: '2026-12-31' });
    assert.equal((await sendReminders(NOW, messaging)).sent, 1); // a new date is a new reminder
});

test('phones without permission are skipped and dead addresses are removed', async () => {
    await StockItem.deleteMany();
    const [silent, gone] = [phone(), phone()];
    await silent.add('Milk', '2026-12-29');
    await gone.add('Milk', '2026-12-29');
    await gone.call('POST', '/api/user/fcm', { token: 'dead' });
    assert.equal((await sendReminders(NOW, fakeMessaging('dead'))).sent, 0);
    assert.equal((await Device.findOne({ deviceId: gone.id })).fcmToken, undefined);
    assert.equal((await StockItem.findOne({ reminded: false })).name, 'Milk'); // the silent phone can still get it later
});

test('notifications can be switched off', async () => {
    const p = phone();
    await p.call('POST', '/api/user/fcm', { token: 'x' });
    await p.call('DELETE', '/api/user/fcm');
    assert.equal((await Device.findOne({ deviceId: p.id })).fcmToken, undefined);
});

test('only the scheduler can start the reminders', async () => {
    const p = phone();
    const run = async (authorization) => (await p.call('POST', '/api/jobs/expiry-reminders', undefined, authorization && { authorization })).status;
    assert.deepEqual([await run(), await run('Bearer wrong'), await run(`Bearer ${'s'.repeat(40)}`)], [401, 401, 200]);
    process.env.JOB_SECRET = '';
    assert.equal(await run('Bearer '), 401);
    process.env.JOB_SECRET = 's'.repeat(40);
});

test('the list is part of the download and of deletion', async () => {
    const p = phone();
    await p.add('Only mine');
    assert.deepEqual((await p.call('GET', '/api/user/export')).data.atHome.map(i => i.name), ['Only mine']);
    await p.call('DELETE', '/api/user', { confirm: 'DELETE' });
    assert.equal(await StockItem.countDocuments({ name: 'Only mine' }), 0);
});
