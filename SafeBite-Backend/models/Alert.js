const mongoose = require('mongoose');

const LEVELS = ['info', 'warning', 'emergency'];

// A message to everyone, shown on the home page until it expires
const alertSchema = new mongoose.Schema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    level: { type: String, enum: LEVELS, default: 'info' },
    expiresAt: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Alert', alertSchema);
module.exports.LEVELS = LEVELS;
