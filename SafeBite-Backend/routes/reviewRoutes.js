const express = require('express');
const router = express.Router();
const { requireDevice } = require('../middlewares/deviceAuth');
const { getProductReviews, postReview } = require('../controllers/reviewController');

router.get('/:barcode', getProductReviews);
router.post('/', requireDevice, postReview);

module.exports = router;
