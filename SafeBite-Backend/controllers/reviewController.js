const Review = require('../models/Review');

const BARCODE = /^[0-9]{8,14}$/;
const isRating = (value) => Number.isInteger(value) && value >= 1 && value <= 5;

// The author's identity is private: never return it
const toPublicReview = ({ _id, userName, healthRating, tasteRating, comment, date }) =>
    ({ _id, userName, healthRating, tasteRating, comment, date });

// 1. GET REVIEWS FOR A PRODUCT
exports.getProductReviews = async (req, res) => {
    const { barcode } = req.params;
    if (!BARCODE.test(barcode)) return res.status(400).json({ message: "Invalid barcode" });

    try {
        const [reviews, [stats]] = await Promise.all([
            Review.find({ barcode }).sort({ createdAt: -1 }).limit(50).lean(),
            Review.aggregate([
                { $match: { barcode } },
                { $group: { _id: null, total: { $sum: 1 }, health: { $avg: '$healthRating' }, taste: { $avg: '$tasteRating' } } }
            ])
        ]);
        res.json({
            success: true,
            data: reviews.map(toPublicReview),
            summary: {
                total: stats?.total || 0,
                avgHealth: (stats?.health || 0).toFixed(1),
                avgTaste: (stats?.taste || 0).toFixed(1)
            }
        });
    } catch (err) {
        console.error('Reviews failed:', err.message);
        res.status(500).json({ message: "Error fetching reviews" });
    }
};

// 2. POST A REVIEW (one per person per product; posting again edits it)
exports.postReview = async (req, res) => {
    const { barcode, healthRating, tasteRating, comment } = req.body || {};
    const text = typeof comment === 'string' ? comment.trim() : '';
    if (!BARCODE.test(String(barcode)) || !isRating(healthRating) || !isRating(tasteRating) || !text || text.length > 500) {
        return res.status(400).json({ message: "Please check the review." });
    }

    try {
        const review = await Review.findOneAndUpdate(
            { barcode: String(barcode), user: req.user._id },
            { userName: req.user.name, healthRating, tasteRating, comment: text, date: new Date() },
            { upsert: true, returnDocument: 'after', runValidators: true }
        ).lean();
        res.json({ success: true, data: toPublicReview(review) });
    } catch (err) {
        console.error('Review failed:', err.message);
        res.status(500).json({ message: "Error posting review" });
    }
};
