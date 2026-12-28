const express = require('express');
const router = express.Router();
const { protectAdmin } = require('../middlewares/adminFirewall');
const auditLogger = require('../middlewares/auditLogger');
const { getDailyCard, createCard, getAllIngredients } = require('../controllers/contentController');

router.get('/daily-card', getDailyCard);
router.post('/card', protectAdmin, auditLogger, createCard); 
router.get('/ingredients', getAllIngredients);

module.exports = router;