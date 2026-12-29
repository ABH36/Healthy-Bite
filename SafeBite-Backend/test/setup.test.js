const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { parse } = require('dotenv');
const { toRenderSettings } = require('../scripts/renderSettings');
const { hashPassword } = require('../utils/password');
const firebase = require('../config/firebaseAdmin');

const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const LOCAL = {
    MONGO_URI: 'mongodb+srv://u:p@host/healthybite?appName=Cluster0', JWT_SECRET: 'j'.repeat(64), ADMIN_PASSWORD_HASH: hashPassword('x'), JOB_SECRET: 's'.repeat(64),
    FIREBASE_PROJECT_ID: 'p', FIREBASE_CLIENT_EMAIL: 'a@p.iam.gserviceaccount.com', FIREBASE_PRIVATE_KEY: privateKey, ADMIN_SECRET: 'old', VITE_ADMIN_SECRET: 'old', PORT: '5000', GEMINI_API_KEY: 'g'
};

test('the Render file has what the server needs and none of the old settings', () => {
    const { text, problems } = toRenderSettings(LOCAL);
    assert.deepEqual(problems, []);
    const pasted = parse(text);
    assert.deepEqual([pasted.NODE_ENV, pasted.MONGO_URI, pasted.ADMIN_PASSWORD_HASH], ['production', LOCAL.MONGO_URI, LOCAL.ADMIN_PASSWORD_HASH]);
    assert.doesNotMatch(text, /ADMIN_SECRET|PORT=|GEMINI_PAID_PLAN/);
    assert.equal(text.trim().split('\n').length, 10);

    Object.assign(process.env, pasted);
    assert.ok(firebase.getAuth()); // the Firebase key survives the trip
});

test('it is refused while something is missing', () => {
    assert.equal(toRenderSettings({ ...LOCAL, JWT_SECRET: '', JOB_SECRET: 'short' }).problems.length, 2);
});
