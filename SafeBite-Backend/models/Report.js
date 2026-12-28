const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
    barcode: { type: String, required: true },
    productName: { type: String },
    issueType: { 
        type: String, 
        enum: ['Wrong Ingredients', 'Incorrect Risk', 'Incorrect Risk Score', 'Barcode Error', 'Other'],
        required: true 
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    deviceId: { type: String }, // old reports only
    description: { type: String },
    
    // 🔧 FIX 1: Add 'Rejected' to enum
    status: { 
        type: String, 
        enum: ['Pending', 'Resolved', 'Rejected'], 
        default: 'Pending' 
    },

    // 🔧 FIX 2: Separate Admin Note Field (Clean Data)
    adminNote: { type: String } 

}, {
    timestamps: true
});

module.exports = mongoose.model('Report', reportSchema);