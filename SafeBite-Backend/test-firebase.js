const admin = require("firebase-admin");
const path = require("path");
const serviceAccountPath = path.join(__dirname, "firebaseAdmin.json");

try {
    const serviceAccount = require(serviceAccountPath);
    console.log("Service account loaded.");
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    console.log("SUCCESS: Firebase initialized.");
} catch (err) {
    console.error("ERROR:", err.message);
}
