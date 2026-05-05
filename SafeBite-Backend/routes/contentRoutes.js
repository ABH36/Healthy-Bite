const express = require('express');
const router = express.Router();
const { protectAdmin } = require('../middlewares/adminFirewall');
const { getDailyCard, getWeeklyIndex, createCard, getAllIngredients } = require('../controllers/contentController');

router.get('/daily-card', getDailyCard);
router.get('/weekly-index', getWeeklyIndex);
router.post('/card', protectAdmin, createCard); 
router.get('/ingredients', getAllIngredients);

module.exports = router;