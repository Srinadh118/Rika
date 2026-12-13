const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const profileService = require('./profile.service');

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try { return res.json({ data: { profile: await profileService.get(req.auth.userId) } }); }
  catch (error) { return next(error); }
});

router.post('/setup', async (req, res, next) => {
  try { return res.status(201).json({ data: await profileService.setup(req.auth.userId, req.body) }); }
  catch (error) { return next(error); }
});

router.patch('/', async (req, res, next) => {
  try { return res.json({ data: { profile: await profileService.update(req.auth.userId, req.body) } }); }
  catch (error) { return next(error); }
});

module.exports = router;
