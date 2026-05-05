const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

const serviceAccountPath = path.join(__dirname, "..", "firebaseAdmin.json");

let firebaseAdmin;

if (fs.existsSync(serviceAccountPath)) {
    try {
        const serviceAccount = require(serviceAccountPath);
        
        // Basic validation of placeholder
        if (serviceAccount.project_id === "YOUR_PROJECT_ID") {
            console.warn("⚠️ Firebase: Using placeholder credentials. Push notifications will NOT work.");
        }

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });

        firebaseAdmin = admin;
        console.log("🔥 Firebase National Alert Engine READY");
    } catch (error) {
        console.error("❌ Firebase Initialization Error:", error.message);
        firebaseAdmin = {
            messaging: () => ({
                sendEachForMulticast: () => {
                    console.error("❌ Push Failed: Firebase not initialized correctly.");
                    return { successCount: 0, failureCount: 0 };
                }
            })
        };
    }
} else {
    console.error("❌ Firebase: firebaseAdmin.json NOT FOUND in backend root.");
    firebaseAdmin = {
        messaging: () => ({
            sendEachForMulticast: () => {
                console.error("❌ Push Failed: firebaseAdmin.json missing.");
                return { successCount: 0, failureCount: 0 };
            }
        })
    };
}

module.exports = firebaseAdmin;
