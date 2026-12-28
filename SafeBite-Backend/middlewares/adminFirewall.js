const jwt = require('jsonwebtoken');

const protectAdmin = (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ message: 'Access denied. Please log in.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (decoded.role !== 'admin') return res.status(403).json({ message: 'Admin role required.' });
        req.admin = decoded;
        next();
    } catch {
        return res.status(401).json({ message: 'Session expired or invalid.' });
    }
};

module.exports = { protectAdmin };
