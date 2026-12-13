const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const trackerService = require('./tracker.service');

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try { return res.json({ data: { trackers: await trackerService.list(req.auth.userId) } }); }
  catch (error) { return next(error); }
});

router.post('/', async (req, res, next) => {
  try { return res.status(201).json({ data: { tracker: await trackerService.create(req.auth.userId, req.body) } }); }
  catch (error) { return next(error); }
});

router.patch('/:trackerId', async (req, res, next) => {
  try { return res.json({ data: { tracker: await trackerService.update(req.auth.userId, req.params.trackerId, req.body) } }); }
  catch (error) { return next(error); }
});

router.delete('/:trackerId', async (req, res, next) => {
  try { return res.json({ data: { tracker: await trackerService.archive(req.auth.userId, req.params.trackerId) } }); }
  catch (error) { return next(error); }
});

module.exports = router;
