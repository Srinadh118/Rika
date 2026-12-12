const { Router } = require('express');
const authRoutes = require('../features/auth/auth.routes');

const router = Router();
router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));
router.use('/auth', authRoutes);

module.exports = router;
