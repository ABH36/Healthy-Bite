const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    deviceId: { type: String, required: true, unique: true },
    
    // SHA-256 of the secret key held by the user's device. Never returned by queries by default.
    deviceKeyHash: { type: String, select: false },

    name: { type: String, default: "User" }, // For Profile
    
    // ✅ NEW: Gamification Fields
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastLogDate: { type: Date }, // ✅ BUG FIX: Changed from String to Date object for robust timezone calculation

    healthProfile: {
        age: { type: Number },
        gender: { type: String },
        dietType: { type: String, default: 'No Preference' }, // Added from previous step
        conditions: [String],
        allergens: [String]
    },

    fcmToken: { type: String },

    dailyLog: [{
        date: String, // "YYYY-MM-DD"
        products: [{
            barcode: String,
            name: String,
            riskScore: Number,
            time: { type: Date, default: Date.now }
        }],
        totalPoisonScore: { type: Number, default: 0 }
    }]
}, {
    timestamps: true
});

// ✅ INDEX: Faster lookup for notifications, sparse means only users with tokens are indexed
userSchema.index({ fcmToken: 1 }, { sparse: true });

module.exports = mongoose.model('User', userSchema);