const mongoose = require('mongoose');

const ISSUES = ['Wrong Ingredients', 'Incorrect Risk', 'Barcode Error', 'Other'];

// A mistake that a user found, or a product they miss
const reportSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    deviceId: { type: String }, // old reports only
    barcode: { type: String, required: true },
    productName: { type: String },
    issueType: { type: String, enum: [...ISSUES, 'Incorrect Risk Score'], required: true }, // the last one is from old reports
    description: { type: String },
    status: { type: String, enum: ['Pending', 'Resolved', 'Rejected'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
module.exports.ISSUES = ISSUES;
