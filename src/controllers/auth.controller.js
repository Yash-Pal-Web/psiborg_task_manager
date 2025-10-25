const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const redisSingleton = require('../config/redisClientSingleton');
const nodemailer = require('nodemailer');

const SALT_ROUNDS = 10;

async function createTransport() {
  const fromEnv = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;
  if(fromEnv) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
  } else {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    transporter.testAccount = testAccount;
    return transporter;
  }
}

async function register(req, res) {
  const { username, email, password } = req.body;
  const exists = await User.findOne({ $or: [{ email }, { username }] });
  if(exists) return res.status(400).json({ message: 'User already exists' });
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const u = new User({ username, email, password: hashed });
  await u.save();

  try {
    const transporter = await createTransport();
    const info = await transporter.sendMail({
      from: '"Task Manager" <no-reply@example.com>',
      to: email,
      subject: 'Welcome to Task Manager - Confirm your account',
      text: `Hello ${username},\n\nThanks for registering. This is a confirmation email.`,
      html: `<p>Hello ${username},</p><p>Thanks for registering. This is a confirmation email.</p>`
    });
    let preview = null;
    if(transporter.testAccount) {
      preview = nodemailer.getTestMessageUrl(info);
      console.log('Ethereal preview URL:', preview);
    } else {
      console.log('Email sent:', info.messageId);
    }
    return res.status(201).json({ message: 'Registered', previewUrl: preview });
  } catch (err) {
    console.error('Failed to send email', err);
    return res.status(201).json({ message: 'Registered (email failed)' });
  }
}

async function login(req, res) {
  const { identifier, password } = req.body;
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] });
  if(!user) return res.status(401).json({ message: 'Invalid credentials' });
  const match = await bcrypt.compare(password, user.password);
  if(!match) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ sub: user._id, roles: user.roles }, process.env.JWT_SECRET || 'supersecretkey', { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
  res.json({ token });
}

async function logout(req, res) {
  const authHeader = req.headers.authorization;
  if(!authHeader) return res.status(400).json({ message: 'No token' });
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.decode(token);
    if(!decoded || !decoded.exp) return res.status(400).json({ message: 'Invalid token' });
    const ttl = decoded.exp * 1000 - Date.now();
    const redisClient = redisSingleton.getClient();
    if(ttl > 0 && redisClient) {
      await redisClient.set(`bl:${token}`, '1', { PX: ttl });
    }
    return res.json({ message: 'Logged out' });
  } catch (err) {
    return res.status(400).json({ message: 'Error logging out' });
  }
}

module.exports = { register, login, logout };
