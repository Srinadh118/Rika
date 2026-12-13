const { Router } = require('express');
const authRoutes = require('../features/auth/auth.routes');
const profileRoutes = require('../features/profile/profile.routes');
const trackerRoutes = require('../features/trackers/tracker.routes');
const dayRoutes = require('../features/days/day.routes');
const weekRoutes = require('../features/days/week.routes');

const router = Router();
router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/trackers', trackerRoutes);
router.use('/days', dayRoutes);
router.use('/weeks', weekRoutes);

module.exports = router;
