const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const dayService = require('./day.service');

const router = Router();
router.use(authenticate);

router.get('/current', async (req, res, next) => {
  try { return res.json({ data: { week: await dayService.getWeek(req.auth.userId) } }); }
  catch (error) { return next(error); }
});

router.get('/:weekStart', async (req, res, next) => {
  try { return res.json({ data: { week: await dayService.getWeek(req.auth.userId, req.params.weekStart) } }); }
  catch (error) { return next(error); }
});

module.exports = router;
