const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const auth = require('./auth.service');
const { authenticate } = require('../../middleware/authenticate');
const { nodeEnv, refreshTtlDays } = require('../../config/env');

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });
const cookieOptions = {
  httpOnly: true,
  secure: nodeEnv === 'production',
  sameSite: 'strict',
  path: '/api/v1/auth',
  maxAge: refreshTtlDays * 24 * 60 * 60 * 1000,
};
const clearCookieOptions = { httpOnly: true, secure: nodeEnv === 'production', sameSite: 'strict', path: '/api/v1/auth' };

function validateCredentials(req, res, next) {
  const { email, password, client } = req.body || {};
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A valid email is required' } });
  }
  if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Password must be between 10 and 128 characters' } });
  }
  if (!['web', 'mobile'].includes(client)) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'client must be web or mobile' } });
  }
  req.credentials = { email: email.trim().toLowerCase(), password, client };
  next();
}

function respondWithSession(req, res, session, client) {
  const body = { data: { accessToken: session.accessToken, user: session.user } };
  if (client === 'web') res.cookie('refreshToken', session.refreshToken, cookieOptions);
  else body.data.refreshToken = session.refreshToken;
  return res.json(body);
}

router.post('/register', authLimiter, validateCredentials, async (req, res, next) => {
  try {
    const session = await auth.register(req.credentials.email, req.credentials.password);
    return respondWithSession(req, res, session, req.credentials.client);
  } catch (error) { return next(error); }
});

router.post('/login', authLimiter, validateCredentials, async (req, res, next) => {
  try {
    const session = await auth.login(req.credentials.email, req.credentials.password);
    return respondWithSession(req, res, session, req.credentials.client);
  } catch (error) { return next(error); }
});

router.post('/refresh', async (req, res, next) => {
  const client = req.body && req.body.client;
  if (!['web', 'mobile'].includes(client)) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'client must be web or mobile' } });
  const token = client === 'web' ? req.cookies.refreshToken : req.body.refreshToken;
  try {
    const session = await auth.rotateRefreshToken(token);
    if (client === 'web') res.cookie('refreshToken', session.refreshToken, cookieOptions);
    const data = { accessToken: session.accessToken, user: session.user };
    if (client === 'mobile') data.refreshToken = session.refreshToken;
    return res.json({ data });
  } catch (error) {
    if (client === 'web') res.clearCookie('refreshToken', clearCookieOptions);
    return next(error);
  }
});

router.post('/logout', async (req, res, next) => {
  const client = req.body && req.body.client;
  if (!['web', 'mobile'].includes(client)) return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'client must be web or mobile' } });
  const token = client === 'web' ? req.cookies.refreshToken : req.body.refreshToken;
  try {
    await auth.revokeRefreshToken(token);
    if (client === 'web') res.clearCookie('refreshToken', clearCookieOptions);
    return res.status(204).end();
  } catch (error) { return next(error); }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await auth.getUser(req.auth.userId);
    if (!user) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Account no longer exists' } });
    return res.json({ data: { user } });
  } catch (error) { return next(error); }
});

module.exports = router;
