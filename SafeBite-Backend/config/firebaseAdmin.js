const admin = require('firebase-admin');

// Returns the Firebase app, or null when it is not configured.
const getApp = () => {
    const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
    if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) return null;

    try {
        return admin.apps[0] || admin.initializeApp({
            credential: admin.credential.cert({
                projectId: FIREBASE_PROJECT_ID,
                clientEmail: FIREBASE_CLIENT_EMAIL,
                privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
            })
        });
    } catch (err) {
        console.error('Firebase is off, its settings are wrong:', err.message);
        return null;
    }
};

const getMessaging = () => getApp()?.messaging() || null;
const getAuth = () => getApp()?.auth() || null;

module.exports = { getMessaging, getAuth };
