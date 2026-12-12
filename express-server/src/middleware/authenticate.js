const jwt = require('jsonwebtoken');
const { accessSecret } = require('../config/env');

function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'A bearer access token is required' } });
  try {
    const payload = jwt.verify(match[1], accessSecret, { issuer: 'daily-tracker-api', audience: 'daily-tracker-clients' });
    req.auth = { userId: payload.sub };
    return next();
  } catch {
    return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Access token is invalid or expired' } });
  }
}

module.exports = { authenticate };
