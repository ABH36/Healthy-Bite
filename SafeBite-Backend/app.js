const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { allowedOrigins } = require('./config/env');
const { protectAdmin } = require('./middlewares/adminFirewall');
const auditLogger = require('./middlewares/auditLogger');
const { createGeneralLimiter } = require('./middlewares/ipLimiter');

const createApp = () => {
    const app = express();

    app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false);
    app.set('query parser', 'simple');

    app.use(helmet());
    app.use(cors({
        origin: allowedOrigins(),
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'x-device-id', 'x-device-key', 'x-timezone']
    }));

    app.get('/', (req, res) => res.send('HealthyBite API'));
    app.get('/health', (req, res) => {
        const ready = mongoose.connection.readyState === 1;
        res.status(ready ? 200 : 503).json({ ok: ready });
    });

    app.use(createGeneralLimiter());
    app.use('/api/labels', require('./routes/labelRoutes')());
    app.use(express.json({ limit: '50kb' }));

    app.use('/api/products', require('./routes/productRoutes')());
    app.use('/api/user', require('./routes/userRoutes')());
    app.use('/api/stock', require('./routes/stockRoutes'));
    app.use('/api/jobs', require('./routes/jobRoutes')());
    app.use('/api/report', require('./routes/reportRoutes'));
    app.use('/api/admin', require('./routes/adminRoutes')());
    app.use('/api/content', require('./routes/contentRoutes'));
    app.use('/api/alerts', require('./routes/alertRoutes'));
    app.use('/api/reviews', require('./routes/reviewRoutes'));
    app.use('/api/backup', protectAdmin, auditLogger, require('./routes/backupRoutes'));

    app.use((req, res) => res.status(404).json({ message: 'Not found' }));
    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        const status = err.status >= 400 && err.status < 500 ? err.status : 500;
        if (status === 500) console.error('Unhandled error:', err.message);
        res.status(status).json({ message: status === 500 ? 'Server Error' : 'Invalid request' });
    });

    return app;
};

module.exports = createApp;
