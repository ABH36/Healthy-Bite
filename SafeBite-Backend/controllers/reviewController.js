const Review = require('../models/Review');
const User = require('../models/userModel');
const { extractDeviceId } = require('../utils/deviceHelper');

// 1. GET REVIEWS FOR A PRODUCT
exports.getProductReviews = async (req, res) => {
    try {
        const { barcode } = req.params;
        const reviews = await Review.find({ barcode }).sort({ createdAt: -1 });
        
        // Calculate average ratings
        let avgHealth = 0;
        let avgTaste = 0;
        
        if (reviews.length > 0) {
            avgHealth = reviews.reduce((sum, r) => sum + r.healthRating, 0) / reviews.length;
            avgTaste = reviews.reduce((sum, r) => sum + r.tasteRating, 0) / reviews.length;
        }

        res.json({ 
            success: true, 
            data: reviews,
            summary: {
                total: reviews.length,
                avgHealth: avgHealth.toFixed(1),
                avgTaste: avgTaste.toFixed(1)
            }
        });
    } catch (err) {
        res.status(500).json({ message: "Error fetching reviews" });
    }
};

// 2. POST A REVIEW
exports.postReview = async (req, res) => {
    try {
        const deviceId = extractDeviceId(req);
        const { barcode, healthRating, tasteRating, comment } = req.body;
        
        // Fetch user name for the review
        const user = await User.findOne({ deviceId });
        const userName = user ? user.name : "Anonymous";

        const newReview = await Review.create({
            barcode,
            deviceId,
            userName,
            healthRating,
            tasteRating,
            comment
        });

        res.json({ success: true, data: newReview });
    } catch (err) {
        res.status(500).json({ message: "Error posting review" });
    }
};
