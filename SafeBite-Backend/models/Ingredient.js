const mongoose = require('mongoose');

const ingredientSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true, 
        unique: true, 
        trim: true,
        lowercase: true 
    }, 
    
    // ✅ UPDATE: Enum hata diya taki naye categories (Non-Veg, Doubtful etc.) save ho sakein
    riskCategory: { 
        type: String, 
        required: true
        // enum: [...] <--- REMOVED THIS LINE
    },

    riskLevel: { 
        type: Number, 
        min: 0, 
        max: 100, // ✅ UPDATE: Range badha di (kyunki naye logic me hum 100 tak score use kar rahe hain)
        required: true 
    },

    description: {
        type: String,
        required: true
    },

    aliases: [String],
    
    // 👇 Existing Child Logic
    childUnsafe: { 
        type: Boolean, 
        default: false 
    },

    // ✅ NEW: Future Proofing for Non-Veg Logic
    isVegetarian: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model('Ingredient', ingredientSchema);