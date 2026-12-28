const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// Render puts Cloudflare in front of the app, and Cloudflare always overwrites this header,
// so a client cannot fake it there. Anywhere else the header is untrusted and ignored.
const clientIp = (req) => (process.env.RENDER && req.headers['cf-connecting-ip']) || req.ip;

const limiter = (windowMs, limit, message, extra = {}) => rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
    message: { success: false, message },
    ...extra
});

const MINUTE = 60 * 1000;

module.exports = {
    clientIp,
    // Indian mobile networks put many people behind one address, so this is generous.
    createGeneralLimiter: () => limiter(10 * MINUTE, 1000, 'Too many requests. Please try again in a few minutes.'),
    createSearchLimiter: () => limiter(MINUTE, 30, 'Too many searches. Please wait a minute.'),
    createAccountLimiter: () => limiter(10 * MINUTE, 60, 'Too many requests. Please try again in a few minutes.'),
    // Many phones share an address, but every read costs money
    createPhotoLimiter: () => limiter(60 * MINUTE, 60, 'Too many photos. Please try again later or type the label.'),
    createLoginLimiter: () => limiter(15 * MINUTE, 5, 'Too many failed logins. Please try again in 15 minutes.', { skipSuccessfulRequests: true })
};
