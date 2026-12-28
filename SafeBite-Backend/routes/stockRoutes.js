const express = require('express');
const { requireDevice } = require('../middlewares/deviceAuth');
const { list, add, setExpiry, remove } = require('../controllers/stockController');

const router = express.Router();
router.use(requireDevice);

router.get('/', list);
router.post('/', add);
router.put('/:id', setExpiry);
router.delete('/:id', remove);

module.exports = router;
