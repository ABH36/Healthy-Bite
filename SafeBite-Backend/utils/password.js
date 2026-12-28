const crypto = require('crypto');

const hashPassword = (password) => {
    const salt = crypto.randomBytes(16).toString('hex');
    return `scrypt:${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
};

const verifyPassword = (password, stored) => new Promise((resolve, reject) => {
    const [, salt, hash] = String(stored).split(':');
    if (typeof password !== 'string' || !salt || !hash) return resolve(false);
    crypto.scrypt(password, salt, 64, (err, derived) => {
        if (err) return reject(err);
        const expected = Buffer.from(hash, 'hex');
        resolve(expected.length === derived.length && crypto.timingSafeEqual(expected, derived));
    });
});

module.exports = { hashPassword, verifyPassword };
