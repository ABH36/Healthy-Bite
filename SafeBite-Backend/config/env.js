// Values that were once hardcoded in this public repo. They must never be accepted.
const LEAKED_SECRETS = [
    'safebite_secure_jwt_key',
    'SAFEBITE_SUPER_ADMIN_2025',
    'safebite_admin_secure_key_2025'
];

const HASH_FORMAT = /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/;

// Returns a list of problems. The server refuses to start unless it is empty.
const findEnvProblems = (env = process.env) => {
    const problems = [];
    if (!env.MONGO_URI) problems.push('MONGO_URI is missing.');

    if (!env.JWT_SECRET) problems.push('JWT_SECRET is missing. Run: npm run setup:admin');
    else if (LEAKED_SECRETS.includes(env.JWT_SECRET)) problems.push('JWT_SECRET is a value published on GitHub. Run: npm run setup:admin');
    else if (env.JWT_SECRET.length < 32) problems.push('JWT_SECRET must be at least 32 characters.');

    if (!HASH_FORMAT.test(env.ADMIN_PASSWORD_HASH || '')) problems.push('ADMIN_PASSWORD_HASH is missing or invalid. Run: npm run setup:admin');

    if (env.NODE_ENV === 'production' && !env.FRONTEND_URL) problems.push('FRONTEND_URL is missing (the web address of the app).');
    return problems;
};

const allowedOrigins = (env = process.env) => {
    const configured = (env.FRONTEND_URL || '').split(',').map(o => o.trim().replace(/\/+$/, '')).filter(Boolean);
    const local = env.NODE_ENV === 'production' ? [] : ['http://localhost:5173', 'http://localhost:4173'];
    return [...configured, ...local];
};

module.exports = { findEnvProblems, allowedOrigins, LEAKED_SECRETS };
