const express = require('express');
const router = express.Router();
const { register, login, registerAdmin } = require('../controllers/authController');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);

// Đăng ký admin - chỉ admin hiện tại mới được tạo thêm admin mới
router.post('/register-admin', verifyToken, verifyAdmin, registerAdmin);

module.exports = router;
