const mongoose = require('mongoose');
const { isBarcode } = require('../utils/barcode');

const productSchema = new mongoose.Schema({
    barcode: {
        type: String,
        required: [true, 'Barcode is required'],
        unique: true,
        trim: true,
        validate: { validator: isBarcode, message: 'A barcode has 8 to 14 digits.' }
    },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    image: { type: String, default: '' },

    // Facts printed on the pack. The verdict is always worked out from these, for each user.
    ingredientsText: { type: String, default: '' },
    allergenTags: [String],
    traceTags: [String],
    labelTags: [String],
    categoryTags: { type: [String], index: true },
    nutrition: { sugars: Number, saturates: Number, salt: Number }, // grams per 100 g or 100 ml
    isDrink: { type: Boolean, default: false },
    isWater: { type: Boolean, default: false },
    nonFood: { type: Boolean, default: false },

    source: { type: String, enum: ['openfoodfacts', 'manual'] },
    // From the bulk export, which lacks most allergen tags. The first scan completes it.
    partial: { type: Boolean, default: false },
    dataVersion: Number,
    checkedAt: Date,

    // Verdict without a user profile. Used only to search for better options and for statistics.
    analysis: { status: String, engineVersion: Number },

    ingredients: [String] // products saved before Phase 1
}, { timestamps: true });

productSchema.index({ 'analysis.status': 1, categoryTags: 1 });

module.exports = mongoose.model('Product', productSchema);
