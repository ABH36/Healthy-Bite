const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    deviceId: { type: String, required: true, unique: true },
    
    name: { type: String, default: "User" }, // For Profile
    
    // ✅ NEW: Gamification Fields
    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastLogDate: { type: String }, // Format: "YYYY-MM-DD" used for date calculation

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

module.exports = mongoose.model('User', userSchema);