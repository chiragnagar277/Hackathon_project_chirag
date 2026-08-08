const express = require('express');
const bcrypt = require('bcryptjs');
const repo = require('./repo');
const { signToken, requireAuth } = require('./auth');
const { validateBody } = require('./validate');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const errors = validateBody(req.body, {
      email: { required: true, type: 'email' },
      password: { required: true, type: 'string', maxLen: 200 },
      name: { required: false, type: 'string', maxLen: 120 },
    });
    if (req.body && typeof req.body.password === 'string' && req.body.password.length < 8) {
      errors.push('password must be at least 8 characters.');
    }
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    const existing = await repo.findUserByEmail(req.body.email);
    if (existing) return res.status(409).json({ error: 'An account with that email already exists.' });

    const passwordHash = await bcrypt.hash(req.body.password, 12);
    const user = await repo.createUser({ email: req.body.email, passwordHash, name: req.body.name });
    res.status(201).json({ token: signToken(user), user });
  } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
  try {
    const errors = validateBody(req.body, {
      email: { required: true, type: 'email' },
      password: { required: true, type: 'string' },
    });
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });

    const user = await repo.findUserByEmail(req.body.email);
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    res.json({
      token: signToken(user),
      user: { id: user.id, email: user.email, name: user.name, created_at: user.created_at },
    });
  } catch (err) { next(err); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await repo.findUserById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) { next(err); }
});

module.exports = router;