// npm run import:india -- download   reads the Open Food Facts export (1.6 GB) and keeps India's products in data/india.jsonl
// npm run import:india -- check      shows what would change in the database of .env, changes nothing
// npm run import:india -- load       adds them to the database of .env
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { download, load } = require('../services/indiaImport');

const file = path.join(__dirname, '../data/india.jsonl');
const detailsFile = path.join(__dirname, '../data/india-details.jsonl'); // from scripts/indiaDetails.py

(async () => {
    const step = process.argv[2];
    if (step === 'download') {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        await download(file);
        return console.log('Download complete.');
    }
    if (step !== 'check' && step !== 'load') throw new Error('Use: download, check or load');
    if (!fs.existsSync(file)) throw new Error('Run the download first.');
    await mongoose.connect(process.env.MONGO_URI, { autoIndex: step === 'load' });
    if (!fs.existsSync(detailsFile)) console.warn('Without scripts/indiaDetails.py every product still needs a live lookup for allergens.');
    const { added, updated, kept, skipped } = await load(file, { dryRun: step === 'check', detailsFile });
    console.log(`${step === 'check' ? 'Would add' : 'Added'} ${added}, update ${updated}, leave ${kept} of ours alone, skip ${skipped} without useful data.`);
})().catch(err => {
    console.error('Import stopped:', err.message);
    process.exitCode = 1;
}).finally(() => mongoose.disconnect());
