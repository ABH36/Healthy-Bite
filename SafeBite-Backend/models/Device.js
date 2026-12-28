const mongoose = require('mongoose');

// One phone or browser. Several can belong to the same account.
const deviceSchema = new mongoose.Schema({
    deviceId: { type: String, required: true, unique: true },
    keyHash: { type: String, required: true }, // SHA-256 of the secret key kept on the phone
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fcmToken: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);
