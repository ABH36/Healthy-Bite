const mongoose = require('mongoose');

const AGE_GROUPS = ['adult', 'teen', 'child']; // 18+, 12 to 17, under 12

const foodNeeds = {
    ageGroup: { type: String, enum: AGE_GROUPS },
    dietType: { type: String, default: 'No Preference' },
    watch: [String], // nutrients to limit
    allergens: [String],
    // Old profiles only. Still read by the rules, and cleared on the next save.
    age: { type: Number },
    conditions: [String]
};

const userSchema = new mongoose.Schema({
    // The phone that created this profile. Device.js decides who may open it.
    deviceId: { type: String, required: true, unique: true },
    // False only for profiles from before device keys existed
    claimed: { type: Boolean, default: false },
    firebaseUid: { type: String, unique: true, sparse: true }, // set after Google sign-in

    consent: { version: Number, at: Date },

    name: { type: String, default: 'User' },
    healthProfile: foodNeeds,
    family: [{
        name: { type: String, required: true },
        healthProfile: foodNeeds,
        guardianConfirmedAt: Date // set when the account owner confirmed for a person under 18
    }],

    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },
    lastLogDate: { type: Date },
    dailyLog: [{
        date: String, // YYYY-MM-DD
        products: [{
            barcode: String,
            name: String,
            verdict: String, // AVOID, LIMIT, OK or UNKNOWN; missing on old entries
            time: { type: Date, default: Date.now }
        }]
    }],

    fcmToken: { type: String } // old profiles only, moved to Device when the phone returns
}, { timestamps: true });

userSchema.index({ fcmToken: 1 }, { sparse: true });

module.exports = mongoose.model('User', userSchema);
module.exports.AGE_GROUPS = AGE_GROUPS;
