const express = require('express');
const { getProductByBarcode, addProduct, searchByIngredient } = require('../controllers/productController');
const { protectAdmin } = require('../middlewares/adminFirewall');
const auditLogger = require('../middlewares/auditLogger');
const { optionalDevice } = require('../middlewares/deviceAuth');
const { createSearchLimiter } = require('../middlewares/ipLimiter');

module.exports = () => {
    const router = express.Router();
    router.get('/barcode/:barcode', optionalDevice, getProductByBarcode);
    router.get('/search-ingredient', createSearchLimiter(), optionalDevice, searchByIngredient);
    router.post('/', protectAdmin, auditLogger, addProduct);
    return router;
};
