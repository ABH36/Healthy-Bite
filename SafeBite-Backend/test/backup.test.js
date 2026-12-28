const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { backup, restore, verify } = require('../services/backup');

const { ObjectId, Long } = mongoose.mongo.BSON;
let mongo, client, dir, source, saved;
const dump = async (db, name) => db.collection(name).find().sort({ _id: 1 }).toArray();

before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('any'));
    client = mongoose.connection.getClient();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hb-backup-'));
    source = client.db('SBappName=Cluster0'); // the real name
    await source.collection('users').insertMany([
        { _id: new ObjectId(), deviceId: 'device_1', name: 'आशा "A"\u2028x', healthProfile: { allergens: ['Peanuts'] }, lastLogDate: new Date('2026-12-28T10:00:00Z'), family: [{ _id: new ObjectId(), name: 'Riya' }], big: Long.fromString('9007199254740993'), none: null },
        { _id: 'text-id', counts: 5, app: 'x', doc: { collection: 'y' } }
    ]);
    await source.collection('products').insertMany(Array.from({ length: 1201 }, (_, i) => ({ barcode: String(i), nutrition: { sugars: i / 10 } })));
    await source.createCollection('reviews');
    saved = await backup(source, dir);
});
after(async () => { await mongoose.disconnect(); await mongo?.stop(); fs.rmSync(dir, { recursive: true, force: true }); });

test('a restored database is exactly the same', async () => {
    assert.deepEqual(saved.counts, { products: 1201, reviews: 0, users: 2 });
    const target = client.db('restored');
    assert.deepEqual(await restore(target, saved.file), saved.counts);
    for (const name of ['users', 'products']) assert.deepEqual(await dump(target, name), await dump(source, name));
});

test('restore never touches a database with data in it', async () => {
    const target = client.db('in-use');
    await target.collection('other').insertOne({ _id: 1 });
    await assert.rejects(restore(target, saved.file), /not empty/);
    assert.deepEqual((await target.listCollections().toArray()).map(c => c.name), ['other']);
});

test('a damaged or foreign file is refused before anything is written', async () => {
    const bytes = fs.readFileSync(saved.file);
    const bad = path.join(dir, 'bad.gz');
    const target = client.db('untouched');
    for (const content of [bytes.subarray(0, bytes.length - 200), Buffer.from('hello'), require('node:zlib').gzipSync('{"app":"Other"}\n')]) {
        fs.writeFileSync(bad, content);
        await assert.rejects(verify(bad), /damaged/);
        await assert.rejects(restore(target, bad), /damaged/);
    }
    assert.equal((await target.listCollections().toArray()).length, 0);
});

test('copies older than 30 days go, other files stay', async () => {
    const own = path.join(dir, 'keep');
    fs.mkdirSync(own);
    for (const name of ['healthybite-2026-10-01T10-00-00.jsonl.gz', 'healthybite-2026-12-10T10-00-00.jsonl.gz', 'my-notes.txt']) fs.writeFileSync(path.join(own, name), 'x');
    const { removed } = await backup(source, own, new Date('2026-12-28T12:00:00Z'));
    assert.equal(removed, 1);
    assert.deepEqual(fs.readdirSync(own).sort(), ['healthybite-2026-12-10T10-00-00.jsonl.gz', 'healthybite-2026-12-28T12-00-00.jsonl.gz', 'my-notes.txt']);
});
