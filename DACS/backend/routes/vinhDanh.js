const express = require('express');
const router = express.Router();
const multer = require('multer');
const ctrl = require('../controllers/vinhDanhController');
const interaction = require('../controllers/honorInteractionController');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');

// Chống spam: tối đa 10 lời chúc / 10 phút và 60 lần bấm tim / 10 phút cho mỗi người dùng
const wishLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, max: 10, keyFn: (r) => `wish:${r.user?.id}`,
  message: 'Bạn gửi lời chúc quá nhanh. Vui lòng thử lại sau ít phút.',
});
const likeLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 60, keyFn: (r) => `like:${r.user?.id}` });

// Multer: lưu file vào bộ nhớ RAM (buffer) để upload thẳng lên Supabase
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // Tối đa 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Chỉ chấp nhận file hình ảnh (PNG, JPG...)'));
  },
});

// Tất cả route yêu cầu đăng nhập
router.use(authMiddleware);

// Config vinh danh — chỉ Admin được bật/tắt
router.get('/config', ctrl.getConfig);
router.put('/config', adminOnly, ctrl.updateConfig);

// Danh sách vinh danh (chỉ hiển thị cho SV khi đã công bố; admin luôn xem được)
router.get('/', ctrl.getHonorRoll);

// Thống kê vinh danh
router.get('/stats', ctrl.getHonorStats);

// Lấy mẫu poster hiện tại
router.get('/poster-template', ctrl.getPosterTemplate);

// Upload mẫu poster mới (chỉ admin) — nhận file qua multipart/form-data
router.post('/poster-template', adminOnly, upload.single('file'), ctrl.uploadPosterTemplate);

// Tương tác trên tường vinh danh: lượt thích + lời chúc mừng
router.delete('/loi-chuc/:id', interaction.removeWish);
router.get('/:sinhVienId/tuong-tac', interaction.getInteractions);
router.post('/:sinhVienId/thich', likeLimiter, interaction.toggleLike);
router.post('/:sinhVienId/loi-chuc', wishLimiter, interaction.addWish);

module.exports = router;
