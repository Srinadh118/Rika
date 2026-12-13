const { Router } = require('express');
const { authenticate } = require('../../middleware/authenticate');
const dayService = require('./day.service');

const router = Router();
router.use(authenticate);

router.get('/today', async (req, res, next) => {
  try { return res.json({ data: { day: await dayService.getDayForToday(req.auth.userId) } }); }
  catch (error) { return next(error); }
});

router.get('/:date', async (req, res, next) => {
  try { return res.json({ data: { day: await dayService.getDay(req.auth.userId, req.params.date) } }); }
  catch (error) { return next(error); }
});

router.post('/:date/slots/:trackerId/acknowledge', async (req, res, next) => {
  try { return res.json({ data: { day: await dayService.updateSlot(req.auth.userId, req.params.date, req.params.trackerId, 'acknowledge', req.body || {}) } }); }
  catch (error) { return next(error); }
});

router.post('/:date/slots/:trackerId/entries', async (req, res, next) => {
  try { return res.status(201).json({ data: { day: await dayService.updateSlot(req.auth.userId, req.params.date, req.params.trackerId, 'entry', req.body || {}) } }); }
  catch (error) { return next(error); }
});

router.post('/:date/slots/:trackerId/skip', async (req, res, next) => {
  try { return res.json({ data: { day: await dayService.updateSlot(req.auth.userId, req.params.date, req.params.trackerId, 'skip', req.body || {}) } }); }
  catch (error) { return next(error); }
});

router.post('/:date/slots/:trackerId/review', async (req, res, next) => {
  try { return res.json({ data: { day: await dayService.updateSlot(req.auth.userId, req.params.date, req.params.trackerId, 'review', req.body || {}) } }); }
  catch (error) { return next(error); }
});

router.post('/:date/notes', async (req, res, next) => {
  try { return res.status(201).json({ data: { day: await dayService.addNote(req.auth.userId, req.params.date, req.body || {}) } }); }
  catch (error) { return next(error); }
});

module.exports = router;
