const mongoose = require('mongoose');

// One counter per month for money, and one per person and day for the number of reads
const aiBudgetSchema = new mongoose.Schema({
    _id: String, // "month:2026-12" or "day:2026-12-28:<user>"
    microUsd: { type: Number, default: 0 },
    reads: { type: Number, default: 0 },
    expiresAt: { type: Date, index: { expireAfterSeconds: 0 } }
});

module.exports = mongoose.model('AiBudget', aiBudgetSchema);
