const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const readline = require('readline');
const { pipeline } = require('stream');
const { pipeline: finish } = require('stream/promises');
const { DAY_MS } = require('../utils/days');
const { EJSON } = require('mongoose').mongo.BSON;

const KEEP_DAYS = 30; // the privacy policy mentions this
const NAME = /^healthybite-(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2})\.jsonl\.gz$/;
const BATCH = 500;

const collectionsOf = async (db) => (await db.listCollections({ type: 'collection' }).toArray())
    .map(c => c.name).filter(name => !name.startsWith('system.')).sort();

// readline also ends a line at these two characters, and names can contain them
const oneLine = (json) => json.replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// One line per document, in a form that keeps dates and IDs exact. The last line has the counts,
// so a file that was cut off is noticed.
const lines = async function* (db, counts) {
    yield `${JSON.stringify({ app: 'HealthyBite', format: 1, savedAt: new Date() })}\n`;
    for (const collection of await collectionsOf(db)) {
        counts[collection] = 0;
        for await (const doc of db.collection(collection).find()) {
            counts[collection]++;
            yield `${oneLine(EJSON.stringify({ collection, doc }, { relaxed: false }))}\n`;
        }
    }
    yield `${JSON.stringify({ counts })}\n`;
};

const read = async function* (file) {
    let failure;
    const text = pipeline(fs.createReadStream(file), zlib.createGunzip(), (err) => { failure = err; });
    for await (const line of readline.createInterface({ input: text, crlfDelay: Infinity })) yield EJSON.parse(line, { relaxed: false });
    if (failure) throw failure;
};

// Reads the whole file and returns the number of documents per collection, or throws
const verify = async (file) => {
    const found = {};
    let expected;
    let isOurs = false;
    try {
        for await (const { app, counts, collection } of read(file)) {
            if (app) isOurs = app === 'HealthyBite';
            else if (counts) expected = Object.fromEntries(Object.entries(counts).map(([name, n]) => [name, Number(n)]));
            else found[collection] = (found[collection] || 0) + 1;
        }
    } catch (err) {
        throw new Error(`The backup file is damaged (${err.message}).`);
    }
    if (!isOurs || !expected) throw new Error('The backup file is damaged or not complete.');
    for (const [name, n] of Object.entries(expected)) {
        if ((found[name] || 0) !== n) throw new Error(`The backup file is damaged: ${name} is not complete.`);
    }
    return expected;
};

const backup = async (db, dir, now = new Date()) => {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `healthybite-${now.toISOString().slice(0, 19).replace(/:/g, '-')}.jsonl.gz`);
    const part = `${file}.part`;
    await finish(lines(db, {}), zlib.createGzip(), fs.createWriteStream(part, { mode: 0o600 }));
    const counts = await verify(part);
    fs.renameSync(part, file);

    // Only after a good new copy: old ones still contain people who deleted their data
    const oldest = now.getTime() - KEEP_DAYS * DAY_MS;
    const removed = fs.readdirSync(dir).filter(name => {
        const [, stamp] = name.match(NAME) || [];
        return stamp && Date.parse(`${stamp.replace(/T(\d+)-(\d+)-(\d+)/, 'T$1:$2:$3')}Z`) < oldest;
    });
    removed.forEach(name => fs.unlinkSync(path.join(dir, name)));
    return { file, counts, removed: removed.length };
};

// Only into an empty database, so it can never overwrite anything
const restore = async (db, file) => {
    const counts = await verify(file);
    for (const name of await collectionsOf(db)) {
        if (await db.collection(name).findOne({}, { projection: { _id: 1 } })) {
            throw new Error(`The database "${db.databaseName}" is not empty. Nothing was changed.`);
        }
    }
    let batch = [];
    let current;
    const flush = async () => {
        if (batch.length > 0) await db.collection(current).insertMany(batch);
        batch = [];
    };
    for await (const { collection, doc } of read(file)) {
        if (!doc) continue;
        if (collection !== current || batch.length === BATCH) await flush();
        current = collection;
        batch.push(doc);
    }
    await flush();
    for (const [name, n] of Object.entries(counts)) {
        const actual = await db.collection(name).countDocuments();
        if (actual !== n) throw new Error(`Restore is not complete: ${name} has ${actual} of ${n}.`);
    }
    return counts;
};

module.exports = { backup, restore, verify };
