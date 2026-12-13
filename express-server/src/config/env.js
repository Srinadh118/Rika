const dotenv = require('dotenv');

dotenv.config();

const defaultWebOrigins = ['http://localhost:5173', 'https://rika-topaz.vercel.app'];
const configuredWebOrigins = (process.env.WEB_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean);
const webOrigins = [...new Set([...defaultWebOrigins, ...configuredWebOrigins])];

const required = ['MONGODB_URI', 'JWT_ACCESS_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}
if (process.env.JWT_ACCESS_SECRET.length < 32) {
  throw new Error('JWT_ACCESS_SECRET must be at least 32 characters long');
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI,
  accessSecret: process.env.JWT_ACCESS_SECRET,
  accessTtl: process.env.JWT_ACCESS_TTL || '15m',
  refreshTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS) || 30,
  webOrigins,
};
