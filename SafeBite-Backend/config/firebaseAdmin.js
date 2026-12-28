const admin = require('firebase-admin');

// Returns the messaging client, or null when push is not configured.
const getMessaging = () => {
    const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
    if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return null;

    try {
        if (admin.apps.length === 0) {
            admin.initializeApp({
                credential: admin.credential.cert({
                    projectId: FIREBASE_PROJECT_ID,
                    clientEmail: FIREBASE_CLIENT_EMAIL,
                    privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
                })
            });
        }
        return admin.messaging();
    } catch (err) {
        console.error('Push is off, the Firebase settings are wrong:', err.message);
        return null;
    }
};

module.exports = { getMessaging };
