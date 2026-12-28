// npm run backup                     copies the database of .env to backups/ and checks the copy
// npm run backup -- verify <file>    checks a copy
// npm run backup -- restore <file>   puts a copy into the EMPTY database of RESTORE_URI in .env
// The files contain private data (allergies, food logs). Never share or commit them.
require('dotenv').config({ quiet: true });
const path = require('path');
const mongoose = require('mongoose');
const { backup, restore, verify } = require('../services/backup');

const show = (counts) => Object.entries(counts).map(([name, n]) => `  ${name}: ${n}`).join('\n');
const connect = async (uri) => (await mongoose.connect(uri, { autoIndex: false })).connection.db;

(async () => {
    const [step = 'save', file] = process.argv.slice(2);
    if (step === 'save') {
        const result = await backup(await connect(process.env.MONGO_URI), path.join(__dirname, '../backups'));
        console.log(`Saved and checked: ${result.file}\n${show(result.counts)}`);
        if (result.removed) console.log(`Removed ${result.removed} copies older than 30 days.`);
    } else if (step === 'verify' && file) {
        console.log(`The copy is complete.\n${show(await verify(file))}`);
    } else if (step === 'restore' && file) {
        if (!process.env.RESTORE_URI) throw new Error('Put the address of an empty database in RESTORE_URI first.');
        const db = await connect(process.env.RESTORE_URI);
        console.log(`Restored into "${db.databaseName}".\n${show(await restore(db, file))}`);
    } else throw new Error('Use: npm run backup, or npm run backup -- verify <file>, or npm run backup -- restore <file>');
})().catch(err => {
    console.error('Stopped:', err.message);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
