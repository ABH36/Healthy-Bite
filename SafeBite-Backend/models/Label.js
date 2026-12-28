const mongoose = require('mongoose');

// What one person read from a pack that we do not know. Only that person's family sees it
// until an admin has checked it and added the product.
const labelSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    barcode: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    ingredientsText: { type: String, required: true },
    nutrition: { sugars: Number, saturates: Number, salt: Number }, // grams per 100 g or 100 ml
    isDrink: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'added', 'rejected'], default: 'pending', index: true }
}, { timestamps: true });

labelSchema.index({ user: 1, barcode: 1 }, { unique: true });

module.exports = mongoose.model('Label', labelSchema);
