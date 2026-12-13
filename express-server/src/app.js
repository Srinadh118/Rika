const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('node:path');
const { webOrigins } = require('./config/env');
const { connectDatabase } = require('./config/database');
const apiRoutes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || webOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use('/docs', express.static(path.join(__dirname, '../../docs'), { index: false }));
app.use('/assets', express.static(path.join(__dirname, '../public'), { index: false }));
app.get('/', (req, res) => res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#faf7f1" />
    <title>Daily Tracker API</title>
    <link rel="stylesheet" href="/assets/welcome.css" />
  </head>
  <body>
    <main class="welcome-card">
      <div class="brand"><span class="brand-mark" aria-hidden="true">r</span><span>RIKA / DAILY TRACKER</span></div>
      <p class="eyebrow">SHARED BACKEND</p>
      <h1>Welcome to the Daily Tracker API.</h1>
      <p class="intro">The shared API for the Daily Tracker web and mobile clients is running.</p>
      <a class="link-card featured" href="https://rika-topaz.vercel.app/" target="_blank" rel="noopener noreferrer"><span>Open the Daily Tracker web app</span><span aria-hidden="true">↗</span></a>
      <section class="links" aria-labelledby="docs-heading">
        <h2 id="docs-heading">Project documentation</h2>
        <a class="link-card" href="/docs/index.md"><span>Getting started</span><span aria-hidden="true">↗</span></a>
        <a class="link-card" href="/docs/api.md"><span>API reference</span><span aria-hidden="true">↗</span></a>
        <a class="link-card" href="/docs/authentication.md"><span>Authentication &amp; security</span><span aria-hidden="true">↗</span></a>
      </section>
      <p class="health">Health check: <a href="/api/v1/health"><code>/api/v1/health</code></a></p>
    </main>
  </body>
</html>`));
app.use('/api/v1', async (req, res, next) => {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    return next(error);
  }
}, apiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
