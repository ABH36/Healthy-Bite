const mongoose = require('mongoose');

// "Did you know?" on the home page
const healthCardSchema = new mongoose.Schema({
    title: { type: String, required: true },
    tip: { type: String, required: true },
    language: { type: String, enum: ['en', 'hi'], default: 'en' },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('HealthCard', healthCardSchema);
