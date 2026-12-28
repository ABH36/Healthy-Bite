const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    barcode: { type: String, required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    deviceId: { type: String }, // old reviews only
    userName: { type: String, default: "Anonymous" },
    healthRating: { type: Number, required: true, min: 1, max: 5 },
    tasteRating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    date: { type: Date, default: Date.now }
}, {
    timestamps: true
});

module.exports = mongoose.model('Review', reviewSchema);
