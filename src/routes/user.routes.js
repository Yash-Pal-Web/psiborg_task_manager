const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const { permit } = require('../middlewares/rbac.middleware');
const User = require('../models/user.model');

router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});

// admin can list users
router.get('/', auth, permit('Admin'), async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

module.exports = router;
