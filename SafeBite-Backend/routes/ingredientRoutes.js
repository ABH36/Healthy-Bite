const express = require('express');
const router = express.Router();
const { analyzeIngredients } = require('../controllers/ingredientController');

router.post('/analyze', analyzeIngredients);

module.exports = router;