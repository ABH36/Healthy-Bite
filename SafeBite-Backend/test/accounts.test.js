const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const firebase = require('../config/firebaseAdmin');
const User = require('../models/userModel');
const Device = require('../models/Device');
const Review = require('../models/Review');
const Report = require('../models/Report');
const Product = require('../models/productModel');

const BARCODE = '8900000000011';
const day = (ago) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - ago * 864e5));
let mongo, server, base, deleteUser;

const phone = () => {
    const headers = { 'content-type': 'application/json', 'x-device-id': `device_${crypto.randomUUID()}`, 'x-device-key': crypto.randomBytes(32).toString('hex') };
    const call = async (method, path, body) => {
        const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
        return { status: res.status, data: await res.json().catch(() => null) };
    };
    return {
        id: headers['x-device-id'], call,
        me: async () => (await call('GET', '/api/user/me')).data.data,
        save: (extra) => call('PUT', '/api/user/update', { consent: true, name: 'Asha', ...extra }),
        add: (extra) => call('POST', '/api/user/family', { consent: true, name: 'Papa', ageGroup: 'adult', ...extra }),
        signIn: (who, extra) => call('POST', '/api/user/sign-in', { token: `google:${who}`, consent: true, ...extra }),
        scan: async () => (await call('GET', `/api/products/barcode/${BARCODE}`)).data.data
    };
};

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('accounts'));
    await Promise.all([User, Device, Review, Report].map(M => M.init()));
    await Product.create({ barcode: BARCODE, name: 'Peanut chikki', source: 'manual', dataVersion: 2, checkedAt: new Date(), ingredientsText: 'Peanuts, salt, caffeine', nutrition: { sugars: 1, saturates: 1, salt: 0.1 } });
    // Google itself is replaced; everything after it is real
    deleteUser = mock.fn(async () => {});
    mock.method(firebase, 'getAuth', () => ({
        verifyIdToken: async (token) => {
            const [provider, uid] = token.split(':');
            if (!uid) throw Object.assign(new Error('bad'), { code: 'auth/argument-error' });
            return { uid, firebase: { sign_in_provider: `${provider}.com` } };
        },
        deleteUser
    }));
    server = require('../app')().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server?.close(); await mongoose.disconnect(); await mongo?.stop(); });

test('nothing is saved about a person before consent', async () => {
    const p = phone();
    const refused = await p.call('PUT', '/api/user/update', { name: 'Asha', allergens: ['Peanuts'] });
    assert.deepEqual([refused.status, refused.data.code], [400, 'CONSENT_REQUIRED']);
    assert.equal((await p.signIn('no-consent', { consent: undefined })).data.code, 'CONSENT_REQUIRED');
    assert.equal(await User.countDocuments({ firebaseUid: 'no-consent' }), 0);
    assert.equal((await p.me()).consentNeeded, true);
    await p.save();
    assert.equal((await p.me()).consentNeeded, false);
    assert.equal((await p.save({ consent: undefined, name: 'Asha J' })).status, 200);
});

test('one scan answers for everyone, and one allergy is enough for a warning', async () => {
    const p = phone();
    await p.save();
    assert.equal((await p.scan()).people, undefined);
    await p.add({ name: 'Papa', allergens: ['Peanuts'] });
    await p.add({ name: 'Riya', ageGroup: 'child', guardian: true });
    const scan = await p.scan();
    assert.deepEqual(scan.people.map(x => [x.name, x.analysis.status]), [['Asha', 'OK'], ['Papa', 'AVOID'], ['Riya', 'LIMIT']]);
    assert.deepEqual([scan.status, scan.analysis.status], ['AVOID', 'OK']);
});

test('a person under 18 needs the confirmation of a guardian', async () => {
    const p = phone();
    for (const ageGroup of ['teen', 'child']) assert.equal((await p.add({ ageGroup })).data.code, 'GUARDIAN_REQUIRED');
    assert.equal((await p.add({ ageGroup: undefined })).status, 400);
    const { data } = await p.add({ ageGroup: 'child', guardian: true });
    assert.ok((await User.findOne({ deviceId: p.id })).family[0].guardianConfirmedAt);
    // Turning an adult entry into a child needs it as well
    assert.equal((await p.call('PUT', `/api/user/family/${data.data.family[0].id}`, { name: 'Riya', ageGroup: 'teen' })).data.code, 'GUARDIAN_REQUIRED');
});

test('family members can be changed and removed, only by their own account, up to a limit', async () => {
    const [mine, other] = [phone(), phone()];
    const { data } = await mine.add({ allergens: ['Peanuts'] });
    const path = `/api/user/family/${data.data.family[0].id}`;
    assert.equal((await other.call('PUT', path, { consent: true, name: 'X', ageGroup: 'adult' })).status, 404);
    assert.equal((await other.call('DELETE', path)).status, 404);
    assert.deepEqual((await mine.me()).family[0].allergens, ['Peanuts']);

    assert.equal((await mine.call('PUT', path, { name: 'Papa', ageGroup: 'adult', allergens: ['Kiwi'] })).status, 400);
    await mine.call('PUT', path, { name: 'Papa', ageGroup: 'adult', allergens: ['Soy'] });
    assert.deepEqual((await mine.me()).family[0].allergens, ['Soy']);
    assert.equal((await mine.call('DELETE', path)).data.data.family.length, 0);

    for (let i = 0; i < 9; i++) assert.equal((await mine.add()).status, 200);
    assert.equal((await mine.add()).data.code, 'FAMILY_FULL');
});

test('an old profile keeps its limits until it is saved again', async () => {
    const p = phone();
    await User.collection.insertOne({ deviceId: p.id, name: 'Old', fcmToken: 'old-token', healthProfile: { age: 9, gender: 'Male', conditions: ['Diabetes'], allergens: ['Soy'] } });
    const { me } = await p.me();
    assert.deepEqual([me.ageGroup, me.watch, me.allergens], ['child', ['Sugar'], ['Soy']]);
    assert.equal((await Device.findOne({ deviceId: p.id })).fcmToken, 'old-token');
    await p.save({ watch: ['Salt'] });
    const saved = (await User.collection.findOne({ deviceId: p.id }));
    assert.deepEqual([saved.healthProfile.watch, saved.healthProfile.conditions?.length || 0, saved.healthProfile.age, saved.fcmToken], [['Salt'], 0, undefined, undefined]);
});

test('only a valid Google sign-in is accepted', async () => {
    const p = phone();
    for (const token of [undefined, { $ne: null }, 'garbage', 'password:asha']) {
        assert.equal((await p.call('POST', '/api/user/sign-in', { token, consent: true })).status, 401);
    }
    assert.equal((await p.me()).signedIn, false);
});

test('a second phone opens the same family, and a stranger does not', async () => {
    const [first, second, stranger] = [phone(), phone(), phone()];
    await first.save({ allergens: ['Peanuts'] });
    await first.signIn('two-phones');
    assert.equal((await second.signIn('two-phones')).status, 200);
    assert.deepEqual((await second.me()).me.allergens, ['Peanuts']);
    assert.equal((await second.me()).family.length, 0);
    await second.add({ name: 'Riya' });
    assert.equal((await first.me()).family[0].name, 'Riya');
    await stranger.signIn('someone-else');
    assert.deepEqual((await stranger.me()).me.allergens, []);
    assert.equal(await User.countDocuments({ deviceId: second.id }), 0);
});

test('signing in never drops an allergy that was saved on the phone', async () => {
    const [old, fresh] = [phone(), phone()];
    await old.save({ allergens: ['Soy'] });
    await old.signIn('merge');
    await old.call('POST', '/api/user/log', { barcode: BARCODE });
    await old.call('POST', '/api/reviews', { barcode: BARCODE, healthRating: 1, tasteRating: 1, comment: 'account review' });

    await fresh.save({ name: 'Guest', allergens: ['Peanuts'] });
    await fresh.add({ name: 'Same as Asha', allergens: ['Soy'] });
    await fresh.call('POST', '/api/user/log', { barcode: BARCODE });
    await fresh.call('POST', '/api/reviews', { barcode: BARCODE, healthRating: 5, tasteRating: 5, comment: 'guest review' });
    await fresh.call('POST', '/api/report', { barcode: BARCODE, issueType: 'Other' });
    await fresh.signIn('merge');

    const me = await fresh.me();
    assert.deepEqual([me.name, me.family.map(p => [p.name, p.allergens])], ['Asha', [['Guest', ['Peanuts']]]]);
    assert.deepEqual([me.dailyLog.length, me.dailyLog[0].products.length], [1, 2]);
    const account = await User.findOne({ firebaseUid: 'merge' });
    assert.deepEqual((await Review.find({ user: account._id })).map(r => r.comment), ['account review']);
    assert.equal(await Report.countDocuments({ user: account._id }), 1);
});

test('a phone cannot switch accounts without signing out', async () => {
    const p = phone();
    await p.signIn('one');
    assert.equal((await p.signIn('two')).data.code, 'OTHER_ACCOUNT');
});

test('signing out closes this phone only, and its ID opens nothing afterwards', async () => {
    const [a, b] = [phone(), phone()];
    assert.equal((await a.call('POST', '/api/user/sign-out')).status, 400);
    await a.save({ allergens: ['Peanuts'] });
    await a.signIn('out');
    await b.signIn('out');
    assert.equal((await a.call('POST', '/api/user/sign-out')).status, 200);
    const again = await a.call('GET', '/api/user/me');
    assert.deepEqual([again.status, again.data.code], [401, 'DEVICE_REJECTED']);
    assert.deepEqual((await b.me()).me.allergens, ['Peanuts']);
});

test('the download has everything of this account and nothing of others', async () => {
    const [mine, other] = [phone(), phone()];
    await other.save({ name: 'Stranger' });
    await other.call('POST', '/api/reviews', { barcode: BARCODE, healthRating: 5, tasteRating: 5, comment: 'not mine' });
    await mine.save({ allergens: ['Peanuts'] });
    await mine.add({ name: 'Riya', ageGroup: 'child', guardian: true });
    await mine.call('POST', '/api/user/log', { barcode: BARCODE });
    await mine.call('POST', '/api/reviews', { barcode: BARCODE, healthRating: 2, tasteRating: 2, comment: 'mine' });
    await mine.call('POST', '/api/report', { barcode: BARCODE, issueType: 'Other', description: 'my report' });
    const { data } = await mine.call('GET', '/api/user/export');
    assert.deepEqual(data.people.map(p => p.name), ['Asha', 'Riya']);
    assert.deepEqual([data.foodLog[0].products.length, data.reviews[0].comment, data.reports[0].description, data.devices.length], [1, 'mine', 'my report', 1]);
    assert.ok(data.consent.at);
    assert.doesNotMatch(JSON.stringify(data), /Stranger|not mine|keyHash|device_/);
});

test('deleting removes everything of this account, the Google link included, and nothing of others', async () => {
    const [mine, tablet, other] = [phone(), phone(), phone()];
    for (const p of [mine, other]) {
        await p.save({ allergens: ['Peanuts'] });
        await p.call('POST', '/api/reviews', { barcode: BARCODE, healthRating: 2, tasteRating: 2, comment: 'x' });
        await p.call('POST', '/api/report', { barcode: BARCODE, issueType: 'Other' });
    }
    await mine.signIn('gone');
    await tablet.signIn('gone');
    const { _id } = await User.findOne({ firebaseUid: 'gone' });
    const count = (M, field = 'user') => M.countDocuments({ [field]: _id });

    assert.equal((await mine.call('DELETE', '/api/user')).status, 400);
    assert.equal(await count(User, '_id'), 1);
    assert.equal((await mine.call('DELETE', '/api/user', { confirm: 'DELETE' })).status, 200);
    assert.deepEqual(await Promise.all([count(User, '_id'), count(Device), count(Review), count(Report)]), [0, 0, 0, 0]);
    assert.deepEqual(deleteUser.mock.calls.at(-1).arguments, ['gone']);

    const theirs = await User.findOne({ deviceId: other.id });
    assert.deepEqual(theirs.healthProfile.allergens, ['Peanuts']);
    assert.equal(await Review.countDocuments({ user: theirs._id }), 1);
    assert.deepEqual((await tablet.me()).me.allergens, []);
});

test('the food log is kept for 90 days', async () => {
    const p = phone();
    await p.save();
    await User.updateOne({ deviceId: p.id }, { dailyLog: [{ date: day(120), products: [] }, { date: day(60), products: [] }] });
    await p.call('POST', '/api/user/log', { barcode: BARCODE });
    assert.deepEqual((await p.me()).dailyLog.map(d => d.date), [day(60), day(0)]);
});
