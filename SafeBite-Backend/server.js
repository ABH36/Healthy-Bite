require('dotenv').config();

const { findEnvProblems } = require('./config/env');
const connectDB = require('./config/db');
const createApp = require('./app');
const { isAvailable } = require('./services/labelReader');
const { getMessaging } = require('./config/firebaseAdmin');

const problems = findEnvProblems();
if (problems.length > 0) {
    console.error(`Server not started. Fix these settings:\n- ${problems.join('\n- ')}`);
    process.exit(1);
}

(async () => {
    await connectDB();
    if (!isAvailable()) console.warn('Photo reading is off. See GEMINI_API_KEY and GEMINI_PAID_PLAN in .env.example.');
    if (!getMessaging()) console.warn('Push notifications are off.');
    const port = process.env.PORT || 5000;
    createApp().listen(port, () => console.log(`HealthyBite API running on port ${port}`));
})();
