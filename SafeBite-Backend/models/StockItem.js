const mongoose = require('mongoose');

// Something the family has at home. All phones of an account see the same list.
const stockItemSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    barcode: { type: String },
    image: { type: String },
    expiresOn: { type: String, index: true }, // YYYY-MM-DD as printed on the pack, or missing
    reminded: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('StockItem', stockItemSchema);
