const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validate.middleware');
const Joi = require('joi');

const registerSchema = Joi.object({
  username: Joi.string().min(3).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required()
});

const loginSchema = Joi.object({
  identifier: Joi.string().required(),
  password: Joi.string().required()
});

router.post('/register', validate(registerSchema), authCtrl.register);
router.post('/login', validate(loginSchema), authCtrl.login);
router.post('/logout', authCtrl.logout);

module.exports = router;
