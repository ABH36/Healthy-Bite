const express = require('express');
const router = express.Router();
const { 
    getProductByBarcode, 
    addProduct, 
    searchByIngredient 
} = require('../controllers/productController');

const { protectAdmin } = require('../middlewares/adminFirewall'); 


router.get('/barcode/:barcode', getProductByBarcode);
router.get('/search-ingredient', searchByIngredient);

router.post('/add', protectAdmin, addProduct); 

module.exports = router;