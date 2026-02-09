const express = require('express');
const router = express.Router();
const { getDailyCard, getWeeklyIndex, createCard } = require('../controllers/contentController');

router.get('/daily-card', getDailyCard);
router.get('/weekly-index', getWeeklyIndex);
router.post('/card', createCard); 

module.exports = router;