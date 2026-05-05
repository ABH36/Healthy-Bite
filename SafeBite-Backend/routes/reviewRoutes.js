const express = require('express');
const router = express.Router();
const { getProductReviews, postReview } = require('../controllers/reviewController');

router.get('/:barcode', getProductReviews);
router.post('/', postReview);

module.exports = router;
