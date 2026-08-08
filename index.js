require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./auth-routes');
const { callClaude } = require('./claudeClient');
const { notFoundHandler, errorHandler } = require('./errorHandler');

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.post('/api/ai', async (req, res, next) => {
  try {
    const body = req.body || {};
    if (typeof body.system !== 'string' || typeof body.userText !== 'string') {
      return res.status(400).json({ error: 'system and userText are required.' });
    }
    const result = await callClaude(body.system, body.userText, body.opts || {});
    res.json(result);
  } catch (err) { next(err); }
});
app.use('/api/auth', authRoutes);
app.use(express.static(path.join(__dirname)));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'autonomous-ai-creator.html')));
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => console.log('Autonomous AI Creator listening on http://localhost:' + port));
}

module.exports = app;