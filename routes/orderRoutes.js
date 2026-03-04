const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getAllOrders
} = require('../controllers/orderController');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

router.post('/', verifyToken, createOrder);
router.get('/my', verifyToken, getMyOrders);
router.get('/', verifyToken, verifyAdmin, getAllOrders);

module.exports = router;
