const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/tongKetController');
const { authMiddleware } = require('../middleware/auth');

router.use(authMiddleware);

// Dữ liệu ảnh tổng kết năm học (?nam_hoc=2025-2026, ?sinh_vien_id= cho admin / cán bộ)
router.get('/', ctrl.getYearSummary);

module.exports = router;
