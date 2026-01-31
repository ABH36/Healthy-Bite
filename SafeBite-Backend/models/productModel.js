const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    barcode: { 
        type: String, 
        required: true, 
        unique: true, 
        index: true 
    },
    name: { type: String, required: true },
    brand: { type: String, default: 'Generic' }, 
    image: { type: String, default: "https://placehold.co/400" }, 
    
    description: { type: String }, 

    category: { type: String, index: true, default: 'Packaged Food' },
    
    ingredients: [String], 

    analysis: {
        status: { 
            type: String, 
            enum: ['GREEN', 'YELLOW', 'RED', 'SAFE', 'MODERATE', 'HIGH'], 
            default: 'SAFE' 
        },
        
        totalRiskScore: { type: Number, default: 0 },
        
        harmfulIngredients: [{
            name: String,
            riskCategory: String,
            description: String,
            riskLevel: { type: Number, default: 0 } // ✅ ADDED: Taaki individual ingredient ka score bhi save rahe
        }],
        
        // ✅ UI Flags
        isChildSafe: { type: Boolean, default: true },
        isEdible: { type: Boolean, default: true }, 
        isVegetarian: { type: Boolean, default: true },

        cachedAt: { type: Date, default: Date.now }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Product', productSchema);