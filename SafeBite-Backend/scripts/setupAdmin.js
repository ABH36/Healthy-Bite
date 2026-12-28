// Creates the admin password hash and token key, and saves them in SafeBite-Backend/.env.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline/promises');
const { hashPassword } = require('../utils/password');
const { LEAKED_SECRETS } = require('../config/env');

const envPath = path.join(__dirname, '..', '.env');

const setValue = (text, key, value) => {
    const line = `${key}=${value}`;
    const existing = new RegExp(`^${key}\\s*=.*$`, 'm');
    if (existing.test(text)) return text.replace(existing, () => line);
    return `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
};

(async () => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const password = (await rl.question('New admin password (12+ characters, visible while you type): ')).trim();
    rl.close();
    if (password.length < 12 || LEAKED_SECRETS.includes(password)) {
        console.error('Please choose a new password with at least 12 characters.');
        process.exit(1);
    }

    let text = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    text = setValue(text, 'JWT_SECRET', crypto.randomBytes(48).toString('hex'));
    text = setValue(text, 'ADMIN_PASSWORD_HASH', hashPassword(password));
    fs.writeFileSync(envPath, text);
    console.log('\nSaved JWT_SECRET and ADMIN_PASSWORD_HASH in SafeBite-Backend/.env');
    console.log('Copy both values from that file into the hosting dashboard, then remember your password.');
})();
