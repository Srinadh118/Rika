const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./user.model');
const RefreshToken = require('./refresh-token.model');
const { accessSecret, accessTtl, refreshTtlDays } = require('../../config/env');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const publicUser = (user) => ({ id: user.id, email: user.email });

function createAccessToken(user) {
  return jwt.sign({ sub: user.id }, accessSecret, { expiresIn: accessTtl, issuer: 'daily-tracker-api', audience: 'daily-tracker-clients' });
}

async function issueSession(user) {
  const refreshToken = crypto.randomBytes(48).toString('base64url');
  const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);
  await RefreshToken.create({ user: user._id, tokenHash: hashToken(refreshToken), expiresAt });
  return { accessToken: createAccessToken(user), refreshToken, user: publicUser(user), expiresAt };
}

async function register(email, password) {
  const existing = await User.exists({ email });
  if (existing) {
    const error = new Error('An account with this email already exists');
    error.status = 409;
    throw error;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, passwordHash });
  return issueSession(user);
}

async function login(email, password) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }
  return issueSession(user);
}

async function rotateRefreshToken(token) {
  if (!token || typeof token !== 'string') {
    const error = new Error('Refresh token is required');
    error.status = 401;
    throw error;
  }
  const tokenHash = hashToken(token);
  const stored = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date() } },
    { new: false },
  );
  if (!stored) {
    const error = new Error('Refresh token is invalid or expired');
    error.status = 401;
    throw error;
  }
  const user = await User.findById(stored.user);
  if (!user) {
    const error = new Error('Account no longer exists');
    error.status = 401;
    throw error;
  }
  return issueSession(user);
}

async function revokeRefreshToken(token) {
  if (!token || typeof token !== 'string') return;
  await RefreshToken.updateOne({ tokenHash: hashToken(token), revokedAt: null }, { $set: { revokedAt: new Date() } });
}

async function getUser(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  return publicUser(user);
}

module.exports = { register, login, rotateRefreshToken, revokeRefreshToken, getUser };
