// npm run setup:render   writes .env.render: everything to paste into Render > Environment > Add from .env
// The file contains secrets. It is ignored by git. Delete it after pasting.
const fs = require('fs');
const path = require('path');
const { parse } = require('dotenv');
const { findEnvProblems } = require('../config/env');

const KEYS = ['MONGO_URI', 'JWT_SECRET', 'ADMIN_PASSWORD_HASH', 'JOB_SECRET', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY',
    'GEMINI_API_KEY', 'GEMINI_PAID_PLAN', 'ANTHROPIC_API_KEY', 'AI_MODEL', 'AI_MONTHLY_LIMIT_USD', 'OFF_CONTACT'];
const FRONTEND_URL = 'https://healthy-bite-omega.vercel.app';

const toRenderSettings = (local) => {
    const settings = { NODE_ENV: 'production', FRONTEND_URL };
    for (const key of KEYS) if (local[key]) settings[key] = local[key];
    const problems = findEnvProblems(settings);
    if ((settings.JOB_SECRET || '').length < 32) problems.push('JOB_SECRET is missing. Run: npm run setup:admin');
    // One line per setting; the app turns \n in the Firebase key back into line breaks
    const text = Object.entries(settings).map(([key, value]) => `${key}=${value.replace(/\r?\n/g, '\\n')}\n`).join('');
    return { text, problems, names: Object.keys(settings) };
};

if (require.main === module) {
    const dir = path.join(__dirname, '..');
    const { text, problems, names } = toRenderSettings(parse(fs.readFileSync(path.join(dir, '.env'))));
    if (problems.length > 0) {
        console.error(`Not written. Fix these first:\n- ${problems.join('\n- ')}`);
        process.exit(1);
    }
    fs.writeFileSync(path.join(dir, '.env.render'), text, { mode: 0o600 });
    console.log(`Written: SafeBite-Backend/.env.render (${names.join(', ')})\nPaste it into Render, then delete the file.`);
}

module.exports = { toRenderSettings };
